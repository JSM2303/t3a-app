// Native presentation only: the original WebContents remains authoritative.
#include <windows.h>
#include <d3d11.h>
#include <dxgi.h>
#include <wrl/client.h>
#include <atomic>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <mutex>
#include <thread>
#include <vector>
#include <stdexcept>
#include "present-frame.hpp"
using Microsoft::WRL::ComPtr;
using Clock=std::chrono::steady_clock;
using t3a::present::Header;
namespace {
struct Frame {Header h{};std::vector<unsigned char> pixels;Clock::time_point at{};};
std::mutex lock;
Frame pending;
std::atomic<bool> done=false;
HWND parent{};
bool quit=false;
unsigned raw=0;
void status(const char* msg){std::printf("%s\n",msg);std::fflush(stdout);}
bool readExact(HANDLE p,void* data,DWORD len){
 auto* ptr=static_cast<unsigned char*>(data);
 while(len){DWORD n=0;if(!ReadFile(p,ptr,len,&n,nullptr)||!n)return false;ptr+=n;len-=n;}
 return true;
}
void readFrames(){
 HANDLE p=GetStdHandle(STD_INPUT_HANDLE);
 while(!done){
  Frame f;
  if(!readExact(p,&f.h,sizeof(f.h))||!t3a::present::valid(f.h))break;
  f.pixels.resize(f.h.bytes);
  if(!readExact(p,f.pixels.data(),f.h.bytes))break;
  f.at=Clock::now();
  {std::lock_guard<std::mutex> g(lock);pending=std::move(f);}
 }
 done=true;
}
LRESULT CALLBACK wnd(HWND w,UINT m,WPARAM a,LPARAM b){
 switch(m){
 case WM_NCHITTEST:return HTTRANSPARENT;
 case WM_MOUSEACTIVATE:return MA_NOACTIVATE;
 case WM_ERASEBKGND:return 1;
 case WM_INPUT:{
  RAWINPUT r{};UINT n=sizeof(r);
  if(GetForegroundWindow()==parent&&GetRawInputData(reinterpret_cast<HRAWINPUT>(b),RID_INPUT,&r,&n,sizeof(RAWINPUTHEADER))!=UINT(-1)&&r.header.dwType==RIM_TYPEKEYBOARD){
   // Only count aggregate keyboard events; never relay or store key values.
   ++raw;
   if(r.data.keyboard.VKey==VK_F10&&!(r.data.keyboard.Flags&RI_KEY_BREAK))quit=true;
  }
  return DefWindowProcW(w,m,a,b);
 }
 case WM_DESTROY:quit=true;return 0;
 default:return DefWindowProcW(w,m,a,b);
 }
}
void check(HRESULT h){if(FAILED(h))throw std::runtime_error("D3D11");}
class Presenter {
 HWND w;
 ComPtr<ID3D11Device> dev;ComPtr<ID3D11DeviceContext> ctx;ComPtr<IDXGISwapChain> swap;
 ComPtr<ID3D11Texture2D> back;
 UINT bw=0,bh=0;
public:
 explicit Presenter(HWND win):w(win){
  DXGI_SWAP_CHAIN_DESC d{};d.BufferDesc.Width=1;d.BufferDesc.Height=1;
  d.BufferDesc.Format=DXGI_FORMAT_B8G8R8A8_UNORM;d.SampleDesc.Count=1;d.BufferUsage=DXGI_USAGE_RENDER_TARGET_OUTPUT;
  d.BufferCount=2;d.OutputWindow=w;d.Windowed=TRUE;d.SwapEffect=DXGI_SWAP_EFFECT_DISCARD;
  check(D3D11CreateDeviceAndSwapChain(nullptr,D3D_DRIVER_TYPE_HARDWARE,nullptr,D3D11_CREATE_DEVICE_BGRA_SUPPORT,nullptr,0,D3D11_SDK_VERSION,&d,&swap,&dev,nullptr,&ctx));
 }
 bool frame(const Frame& f){
  RECT r{};if(!GetClientRect(parent,&r))return false;
  int top=MulDiv(r.bottom,static_cast<int>(f.h.top),static_cast<int>(f.h.clientHeight));
  int width=r.right, height=r.bottom-top;
  // Only present pixel-exact frames; do not stretch if DPI/resize does not match.
  if(width!=static_cast<int>(f.h.width)||height!=static_cast<int>(f.h.height))return false;
  if(!SetWindowPos(w,HWND_TOP,0,top,width,height,SWP_NOACTIVATE))return false;
  if(bw!=f.h.width||bh!=f.h.height){
   back.Reset();ctx->ClearState();
   check(swap->ResizeBuffers(0,f.h.width,f.h.height,DXGI_FORMAT_UNKNOWN,0));
   check(swap->GetBuffer(0,IID_PPV_ARGS(&back)));bw=f.h.width;bh=f.h.height;
  }
  ctx->UpdateSubresource(back.Get(),0,nullptr,f.pixels.data(),f.h.width*4,0);
  if(!IsWindowVisible(w))ShowWindow(w,SW_SHOWNOACTIVATE);
  HRESULT hr=swap->Present(0,0);check(hr);
  return hr==S_OK;
 }
};
}
int main(int argc,char** argv){
 if(argc!=2)return 2;
 SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
 char* end=nullptr;auto value=std::strtoull(argv[1],&end,16);
 if(!value||!end||*end)return 2;
 parent=reinterpret_cast<HWND>(static_cast<UINT_PTR>(value));
 if(!IsWindow(parent))return 2;
 WNDCLASSW wc{};wc.lpfnWndProc=wnd;wc.hInstance=GetModuleHandleW(nullptr);wc.lpszClassName=L"T3APresentation26";
 if(!RegisterClassW(&wc))return 2;
 // Disabled child deliberately cannot take focus from the original game.
 HWND w=CreateWindowExW(WS_EX_NOACTIVATE|WS_EX_TRANSPARENT,wc.lpszClassName,L"",WS_CHILD|WS_DISABLED,0,0,1,1,parent,nullptr,wc.hInstance,nullptr);
 if(!w)return 2;
 std::thread reader(readFrames);
 int result=0;
 try{
  Presenter p(w);
  RAWINPUTDEVICE rid{0x01,0x06,RIDEV_INPUTSINK,w};
  bool rawOk=RegisterRawInputDevices(&rid,1,sizeof(rid))!=FALSE;
  status(rawOk?"READY RAW":"READY");
  bool visible=false;auto last=Clock::now(), report=last, mouseAt=last;
  POINT previous{};GetCursorPos(&previous);
  unsigned presented=0;
  while(!quit&&!done&&IsWindow(parent)){
   MSG msg{};while(PeekMessageW(&msg,nullptr,0,0,PM_REMOVE)){TranslateMessage(&msg);DispatchMessageW(&msg);}
   auto now=Clock::now();
   POINT cursor{};GetCursorPos(&cursor);
   if(cursor.x!=previous.x||cursor.y!=previous.y){mouseAt=now;previous=cursor;}
   RECT bounds{};GetWindowRect(parent,&bounds);
   bool mouse=PtInRect(&bounds,cursor)&&now-mouseAt<std::chrono::milliseconds(900);
   bool allowed=!mouse&&GetForegroundWindow()==parent&&!IsIconic(parent)&&
      !(GetAsyncKeyState(VK_LBUTTON)&0x8000)&&!(GetAsyncKeyState(VK_RBUTTON)&0x8000);
   Frame f;{std::lock_guard<std::mutex> g(lock);if(!pending.pixels.empty())f=std::move(pending);}
   if(allowed&&!f.pixels.empty()&&now-f.at<std::chrono::milliseconds(200)){
    // Show only after the first fresh frame. While the mouse is active use original UI.
    if(p.frame(f)){visible=true;last=now;++presented;}else{ShowWindow(w,SW_HIDE);visible=false;}
   }
   if(!allowed||now-last>std::chrono::milliseconds(250)){if(IsWindowVisible(w))ShowWindow(w,SW_HIDE);visible=false;}
   if(now-report>std::chrono::seconds(1)){
    std::printf("STAT %u %u %u\n",presented,raw,visible?1:0);std::fflush(stdout);
    presented=0;raw=0;report=now;
   }
   Sleep(2);
  }
 }catch(...){status("ERROR D3D11");result=1;}
 ShowWindow(w,SW_HIDE);DestroyWindow(w);
 status("STOP");
 // Unblock a synchronous pipe read when F10 or the parent closes.
 done=true;CancelSynchronousIo(reader.native_handle());reader.join();
 return result;
}
