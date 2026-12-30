// GPU-only presentation of the existing T3A client window. No game simulation.
#include <windows.h>
#include <dwmapi.h>
#include <d3d11.h>
#include <dxgi1_5.h>
#include <windows.graphics.capture.interop.h>
#include <windows.graphics.directx.direct3d11.interop.h>
#include <winrt/Windows.Foundation.h>
#include <winrt/Windows.Foundation.Metadata.h>
#include <winrt/Windows.Graphics.Capture.h>
#include <winrt/Windows.Graphics.DirectX.h>
#include <winrt/Windows.Graphics.DirectX.Direct3D11.h>
#include <wrl/client.h>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <stdexcept>
#include <memory>
#include "gpu-metrics.hpp"
using Microsoft::WRL::ComPtr;
using namespace winrt;
using namespace winrt::Windows::Graphics::Capture;
using namespace winrt::Windows::Graphics::DirectX;
using namespace winrt::Windows::Graphics::DirectX::Direct3D11;
using Clock=std::chrono::steady_clock;
namespace {
HWND parent{};
bool running=true, soloRaw=false, prioridadRaw=false;
ULONGLONG ultimoPulso=0;
t3a::gpu::Counters counts{};
void status(const char* s){std::printf("%s\n",s);std::fflush(stdout);}
void check(HRESULT h){winrt::check_hresult(h);}
LRESULT CALLBACK wnd(HWND h,UINT m,WPARAM w,LPARAM l){
 switch(m){
 case WM_NCHITTEST:return HTTRANSPARENT;
 case WM_MOUSEACTIVATE:return MA_NOACTIVATE;
 case WM_ERASEBKGND:return 1;
 case WM_INPUT:{
  RAWINPUT r{};UINT n=sizeof(r);
  if(GetForegroundWindow()==parent&&GetRawInputData(reinterpret_cast<HRAWINPUT>(l),RID_INPUT,&r,&n,sizeof(RAWINPUTHEADER))!=UINT(-1)&&r.header.dwType==RIM_TYPEKEYBOARD){
   counts.key();
   // Only an anonymous, rate-limited wake-up in the optional priority mode.
   // No key codes, text or key state are transmitted.
   if(prioridadRaw){
    const auto ahora=GetTickCount64();
    if(ahora-ultimoPulso>=8){ultimoPulso=ahora;std::printf("PULSE\n");std::fflush(stdout);}
   }
   if(!soloRaw&&r.data.keyboard.VKey==VK_F10&&!(r.data.keyboard.Flags&RI_KEY_BREAK))running=false;
  }
  return DefWindowProcW(h,m,w,l);
 }
 case WM_DESTROY:running=false;return 0;
 default:return DefWindowProcW(h,m,w,l);
 }
}
bool crop(int w,int h,RECT& client,t3a::gpu::Rect& result){
 RECT outer{},visible{},local{};
 if(!GetClientRect(parent,&local)||!GetWindowRect(parent,&outer))return false;
 POINT origin{0,0};if(!ClientToScreen(parent,&origin))return false;
 client={origin.x,origin.y,origin.x+local.right,origin.y+local.bottom};
 if(SUCCEEDED(DwmGetWindowAttribute(parent,DWMWA_EXTENDED_FRAME_BOUNDS,&visible,sizeof(visible)))&&visible.right-visible.left==w&&visible.bottom-visible.top==h)outer=visible;
 else if(outer.right-outer.left!=w||outer.bottom-outer.top!=h)return false;
 result={client.left-outer.left,client.top-outer.top,local.right,local.bottom};
 return t3a::gpu::validCrop(result,w,h);
}
class Engine {
 HWND overlay;
 ComPtr<ID3D11Device> device;
 ComPtr<ID3D11DeviceContext> context;
 ComPtr<IDXGISwapChain1> chain;
 ComPtr<ID3D11Texture2D> back;
 ComPtr<ID3D11Query> copied;
 Direct3D11CaptureFrame lease{nullptr};
 UINT bw=0,bh=0,flags=0;
 HANDLE latency=nullptr;
public:
 explicit Engine(HWND h):overlay(h){
  check(D3D11CreateDevice(nullptr,D3D_DRIVER_TYPE_HARDWARE,nullptr,D3D11_CREATE_DEVICE_BGRA_SUPPORT,nullptr,0,D3D11_SDK_VERSION,&device,nullptr,&context));
  ComPtr<IDXGIDevice> dx;check(device.As(&dx));ComPtr<IDXGIAdapter> adapter;check(dx->GetAdapter(&adapter));
  ComPtr<IDXGIFactory2> factory;check(adapter->GetParent(IID_PPV_ARGS(&factory)));
  ComPtr<IDXGIFactory5> f5;BOOL tearing=FALSE;
  if(SUCCEEDED(factory.As(&f5)))f5->CheckFeatureSupport(DXGI_FEATURE_PRESENT_ALLOW_TEARING,&tearing,sizeof(tearing));
  flags=DXGI_SWAP_CHAIN_FLAG_FRAME_LATENCY_WAITABLE_OBJECT|(tearing?DXGI_SWAP_CHAIN_FLAG_ALLOW_TEARING:0);
  DXGI_SWAP_CHAIN_DESC1 d{};d.Width=1;d.Height=1;d.Format=DXGI_FORMAT_B8G8R8A8_UNORM;
  d.SampleDesc.Count=1;d.BufferUsage=DXGI_USAGE_RENDER_TARGET_OUTPUT;d.BufferCount=2;
  d.Scaling=DXGI_SCALING_STRETCH;d.SwapEffect=DXGI_SWAP_EFFECT_FLIP_DISCARD;d.AlphaMode=DXGI_ALPHA_MODE_IGNORE;d.Flags=flags;
  check(factory->CreateSwapChainForHwnd(device.Get(),overlay,&d,nullptr,nullptr,&chain));
  factory->MakeWindowAssociation(overlay,DXGI_MWA_NO_ALT_ENTER);
  ComPtr<IDXGISwapChain2> c2;check(chain.As(&c2));check(c2->SetMaximumFrameLatency(1));latency=c2->GetFrameLatencyWaitableObject();
  if(!latency)throw std::runtime_error("no latency handle");
  D3D11_QUERY_DESC q{D3D11_QUERY_EVENT,0};check(device->CreateQuery(&q,&copied));
  DXGI_ADAPTER_DESC ad{};if(SUCCEEDED(adapter->GetDesc(&ad))){std::printf("GPU %u\n",ad.VendorId);std::fflush(stdout);}
 }
 ~Engine(){if(lease){context->Flush();lease=nullptr;}if(latency)CloseHandle(latency);}
 Engine(const Engine&)=delete;Engine& operator=(const Engine&)=delete;
 IDirect3DDevice captureDevice(){
  ComPtr<IDXGIDevice> dx;check(device.As(&dx));
  com_ptr<::IInspectable> inspect;check(CreateDirect3D11DeviceFromDXGIDevice(dx.Get(),inspect.put()));
  return inspect.as<IDirect3DDevice>();
 }
 bool poll(){
  if(!lease)return true;
  BOOL finished=FALSE;const auto hr=context->GetData(copied.Get(),&finished,sizeof(finished),D3D11_ASYNC_GETDATA_DONOTFLUSH);
  check(hr);if(hr==S_OK&&finished){lease.Close();lease=nullptr;return true;}return false;
 }
 bool present(Direct3D11CaptureFrame& f){
  if(!poll())return false;
  const auto size=f.ContentSize();
  RECT dest{};t3a::gpu::Rect r{};
  if(!crop(size.Width,size.Height,dest,r))return false;
  const auto access=f.Surface().as<::Windows::Graphics::DirectX::Direct3D11::IDirect3DDxgiInterfaceAccess>();
  ComPtr<ID3D11Texture2D> source;check(access->GetInterface(IID_PPV_ARGS(&source)));
  D3D11_TEXTURE2D_DESC sd{};source->GetDesc(&sd);
  if(sd.Format!=DXGI_FORMAT_B8G8R8A8_UNORM||!t3a::gpu::validCrop(r,static_cast<int>(sd.Width),static_cast<int>(sd.Height)))return false;
  const auto width=static_cast<UINT>(r.w),height=static_cast<UINT>(r.h);
  if(bw!=width||bh!=height){
   back.Reset();context->ClearState();
   check(chain->ResizeBuffers(0,width,height,DXGI_FORMAT_UNKNOWN,flags));
   bw=width;bh=height;
  }
  // Never wait for a queued old frame. If the compositor is busy, drop this frame.
  if(WaitForSingleObject(latency,0)!=WAIT_OBJECT_0)return false;
  const bool wasVisible=IsWindowVisible(overlay)!=FALSE;
  RECT old{};GetWindowRect(overlay,&old);
  if(!wasVisible||old.left!=dest.left||old.top!=dest.top||old.right!=dest.right||old.bottom!=dest.bottom)
    if(!SetWindowPos(overlay,HWND_TOP,dest.left,dest.top,r.w,r.h,SWP_NOACTIVATE|SWP_NOOWNERZORDER))return false;
  check(chain->GetBuffer(0,IID_PPV_ARGS(&back)));
  D3D11_BOX region{static_cast<UINT>(r.x),static_cast<UINT>(r.y),0,static_cast<UINT>(r.x+r.w),static_cast<UINT>(r.y+r.h),1};
  // Source and destination are GPU resources on the same device; no Map or CPU readback.
  context->CopySubresourceRegion(back.Get(),0,0,0,0,source.Get(),0,&region);
  back.Reset();
  // Hold the producer frame until our GPU copy completes, without waiting on CPU.
  context->End(copied.Get());lease=f;f=nullptr;
  if(!wasVisible)ShowWindow(overlay,SW_SHOWNOACTIVATE);
  const HRESULT hr=chain->Present(0,DXGI_PRESENT_DO_NOT_WAIT|((flags&DXGI_SWAP_CHAIN_FLAG_ALLOW_TEARING)?DXGI_PRESENT_ALLOW_TEARING:0));
  if(hr==DXGI_ERROR_WAS_STILL_DRAWING||hr==DXGI_STATUS_OCCLUDED){context->Flush();if(!wasVisible)ShowWindow(overlay,SW_HIDE);return false;}
  check(hr);return hr==S_OK;
 }
};
}
extern "C" {
__declspec(dllexport) DWORD NvOptimusEnablement=1;
__declspec(dllexport) int AmdPowerXpressRequestHighPerformance=1;
}
int main(int argc,char** argv){
 if(argc!=3&&argc!=4)return 2;
 prioridadRaw=argc==4&&std::strcmp(argv[3],"--raw-priority")==0;
 soloRaw=prioridadRaw||(argc==4&&std::strcmp(argv[3],"--raw-only")==0);
 if(argc==4&&!soloRaw)return 2;
 SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
 char* end=nullptr;const auto n=std::strtoull(argv[1],&end,16);if(!n||!end||*end)return 2;
 parent=reinterpret_cast<HWND>(static_cast<UINT_PTR>(n));
 DWORD pid=0;GetWindowThreadProcessId(parent,&pid);
 char* endPid=nullptr;const auto owner=std::strtoul(argv[2],&endPid,10);
 if(!IsWindow(parent)||!pid||!endPid||*endPid||pid!=owner)return 2;
 HWND h=nullptr;
 // Independent aggregate Raw Input probe, no WGC, GPU, overlay, key injection,
 // or legacy keyboard suppression. Counts only when the supplied T3A HWND is foreground.
 if(soloRaw){
  WNDCLASSW wc{};wc.lpfnWndProc=wnd;wc.hInstance=GetModuleHandleW(nullptr);wc.lpszClassName=L"T3ARawProbe26";
  if(!RegisterClassW(&wc)){status("ERROR clase Raw Input");return 3;}
  h=CreateWindowExW(0,wc.lpszClassName,L"",0,0,0,0,0,HWND_MESSAGE,nullptr,wc.hInstance,nullptr);
  if(!h){status("ERROR ventana Raw Input");return 3;}
  RAWINPUTDEVICE rid{0x01,0x06,RIDEV_INPUTSINK,h};
  if(!RegisterRawInputDevices(&rid,1,sizeof(rid))){DestroyWindow(h);status("ERROR registro Raw Input");return 3;}
  status("READY RAW");auto report=Clock::now();
  while(running&&IsWindow(parent)){
   MSG msg{};while(PeekMessageW(&msg,nullptr,0,0,PM_REMOVE)){if(msg.message==WM_QUIT)running=false;TranslateMessage(&msg);DispatchMessageW(&msg);}
   const auto now=Clock::now();
   if(now-report>=std::chrono::seconds(1)){
    const auto dt=std::chrono::duration<double>(now-report).count();
    std::printf("STAT 0 0 0 %u 0\n",t3a::gpu::rate(counts.raw,dt));std::fflush(stdout);
    counts={};report=now;
   }
   MsgWaitForMultipleObjectsEx(0,nullptr,250,QS_ALLINPUT,MWMO_INPUTAVAILABLE);
  }
  DestroyWindow(h);status("STOP");return 0;
 }
 try{
  winrt::init_apartment(winrt::apartment_type::multi_threaded);
  if(!GraphicsCaptureSession::IsSupported()){status("ERROR WGC no disponible");return 3;}
  WNDCLASSW wc{};wc.lpfnWndProc=wnd;wc.hInstance=GetModuleHandleW(nullptr);wc.lpszClassName=L"T3AGpuPresentation26";
  if(!RegisterClassW(&wc))throw std::runtime_error("window class");
  // Same visible app area; no taskbar entry, no extra controls, no focus.
  h=CreateWindowExW(WS_EX_NOACTIVATE|WS_EX_TOOLWINDOW|WS_EX_TRANSPARENT,wc.lpszClassName,L"",WS_POPUP|WS_DISABLED,0,0,1,1,parent,nullptr,wc.hInstance,nullptr);
  if(!h)throw std::runtime_error("window");
  // Prevent the presentation overlay itself being copied by WGC. Abort if exclusion unavailable.
  if(!SetWindowDisplayAffinity(h,WDA_EXCLUDEFROMCAPTURE)){DestroyWindow(h);status("ERROR exclusion de recaptura no disponible");return 4;}
  Engine engine(h);
  auto factory=get_activation_factory<GraphicsCaptureItem,IGraphicsCaptureItemInterop>();
  GraphicsCaptureItem item{nullptr};
  check(factory->CreateForWindow(parent,guid_of<GraphicsCaptureItem>(),put_abi(item)));
  auto size=item.Size();if(size.Width<=0||size.Height<=0)throw std::runtime_error("empty");
  auto capDevice=engine.captureDevice();
  auto pool=Direct3D11CaptureFramePool::CreateFreeThreaded(capDevice,DirectXPixelFormat::B8G8R8A8UIntNormalized,2,size);
  auto session=pool.CreateCaptureSession(item);
  // The system's own capture indicator remains enabled.
  if(winrt::Windows::Foundation::Metadata::ApiInformation::IsPropertyPresent(L"Windows.Graphics.Capture.GraphicsCaptureSession",L"IsCursorCaptureEnabled"))session.IsCursorCaptureEnabled(false);
  RAWINPUTDEVICE rid{0x01,0x06,RIDEV_INPUTSINK,h};
  const bool rawOk=RegisterRawInputDevices(&rid,1,sizeof(rid))!=FALSE;
  auto frameSignal=std::make_shared<winrt::handle>(CreateEventW(nullptr,FALSE,FALSE,nullptr));
  if(!*frameSignal)throw std::runtime_error("frame event");
  HANDLE frameEvent=frameSignal->get();
  auto frameRevoker=pool.FrameArrived(winrt::auto_revoke,[frameSignal](auto const&,auto const&){SetEvent(frameSignal->get());});
  session.StartCapture();status(rawOk?"READY RAW":"READY");
  auto report=Clock::now(),last=report,mouseAt=report;
  POINT previous{};GetCursorPos(&previous);
  std::uint64_t previousTimestamp=0;
  bool visible=false;
  while(running&&IsWindow(parent)){
   MSG msg{};while(PeekMessageW(&msg,nullptr,0,0,PM_REMOVE)){TranslateMessage(&msg);DispatchMessageW(&msg);}
   const auto now=Clock::now();
   POINT cursor{};GetCursorPos(&cursor);
   if(cursor.x!=previous.x||cursor.y!=previous.y){mouseAt=now;previous=cursor;}
   RECT bounds{};GetWindowRect(parent,&bounds);
   const bool mouse=PtInRect(&bounds,cursor)&&now-mouseAt<std::chrono::milliseconds(700);
   const bool allowed=!mouse&&GetForegroundWindow()==parent&&!IsIconic(parent)&&
     !(GetAsyncKeyState(VK_LBUTTON)&0x8000)&&!(GetAsyncKeyState(VK_RBUTTON)&0x8000);
   const bool copyDone=engine.poll();
   auto f=pool.TryGetNextFrame();
   if(f){
    auto s=f.ContentSize();
    if(s.Width!=size.Width||s.Height!=size.Height){
     ShowWindow(h,SW_HIDE);visible=false;f.Close();f=nullptr;
     if(copyDone&&s.Width>0&&s.Height>0){size=s;pool.Recreate(capDevice,DirectXPixelFormat::B8G8R8A8UIntNormalized,2,size);}
    }else{
     // A frame pool timestamp identifies a producer frame, not a repeated Present.
     const auto stamp=static_cast<std::uint64_t>(f.SystemRelativeTime().count());
     if(stamp!=previousTimestamp||previousTimestamp==0){
      previousTimestamp=stamp;counts.received();
      if(allowed&&engine.present(f)){visible=true;last=now;counts.shown();}
      else{counts.skipped();if(!visible||!allowed)ShowWindow(h,SW_HIDE);}
     }
     if(f)f.Close();
    }
   }
   if(!allowed||now-last>std::chrono::milliseconds(170)){
    if(IsWindowVisible(h))ShowWindow(h,SW_HIDE);visible=false;
   }
   if(now-report>=std::chrono::seconds(1)){
    const auto dt=std::chrono::duration<double>(now-report).count();
    std::printf("STAT %u %u %u %u %u\n",t3a::gpu::rate(counts.source,dt),t3a::gpu::rate(counts.presented,dt),t3a::gpu::rate(counts.dropped,dt),t3a::gpu::rate(counts.raw,dt),visible?1:0);std::fflush(stdout);
    counts={};report=now;
   }
   MsgWaitForMultipleObjectsEx(1,&frameEvent,8,QS_ALLINPUT,MWMO_INPUTAVAILABLE);
  }
  ShowWindow(h,SW_HIDE);frameRevoker.revoke();session.Close();for(int i=0;i<100&&!engine.poll();++i)Sleep(1);pool.Close();DestroyWindow(h);status("STOP");return 0;
 }catch(const winrt::hresult_error& e){
  if(h&&IsWindow(h)){ShowWindow(h,SW_HIDE);DestroyWindow(h);}
  std::printf("ERROR HRESULT %08X\n",static_cast<unsigned>(e.code().value));std::fflush(stdout);return 1;
 }catch(...){if(h&&IsWindow(h)){ShowWindow(h,SW_HIDE);DestroyWindow(h);}status("ERROR GPU");return 1;}
}
