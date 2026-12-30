// T3A native presentation of existing T3A snapshots; no simulation, network or game inputs.
#include <windows.h>
#include <d3d11.h>
#include <dxgi.h>
#include <d3dcompiler.h>
#include <wrl/client.h>
#include <array>
#include <chrono>
#include <cstring>
#include <stdexcept>
#include <string>
#include "visuals.hpp"
#include "frame.hpp"
extern "C" {
__declspec(dllexport) DWORD NvOptimusEnablement=1;
__declspec(dllexport) int AmdPowerXpressRequestHighPerformance=1;
}
using Microsoft::WRL::ComPtr;
using Clock=std::chrono::steady_clock;
using t3a::bridge::Frame;
namespace {
void check(HRESULT h){if(FAILED(h))throw std::runtime_error("Error D3D11");}
constexpr char shader[]=R"(
struct V {float2 p:POSITION;float4 c:COLOR;};
struct O {float4 p:SV_POSITION;float4 c:COLOR;};
O vs(V v){O o;o.p=float4(v.p,0,1);o.c=v.c;return o;}
float4 ps(O o):SV_TARGET{return o.c;}
)";
class Viewer {
 HWND w{};HANDLE pipe{};bool running=true,resized=true;unsigned width=1000,height=620,rawEvents=0;
 float zoom=1;
 std::array<unsigned char,sizeof(Frame)> bytes{};size_t have=0;
 Frame latest{};bool live=false;Clock::time_point last{},lastTitle{};
 ComPtr<ID3D11Device> dev;ComPtr<ID3D11DeviceContext> ctx;ComPtr<IDXGISwapChain> swap;
 ComPtr<ID3D11RenderTargetView> target;ComPtr<ID3D11VertexShader> vs;ComPtr<ID3D11PixelShader> ps;
 ComPtr<ID3D11InputLayout> layout;ComPtr<ID3D11RasterizerState> raster;
 ComPtr<ID3D11Buffer> staticMesh,dynamicMesh;UINT staticCount=0;
 static constexpr UINT capacity=128*240;
 static LRESULT CALLBACK proc(HWND hwnd,UINT msg,WPARAM wparam,LPARAM lparam){
  Viewer* self=reinterpret_cast<Viewer*>(GetWindowLongPtrW(hwnd,GWLP_USERDATA));
  if(msg==WM_NCCREATE){self=static_cast<Viewer*>(reinterpret_cast<CREATESTRUCTW*>(lparam)->lpCreateParams);SetWindowLongPtrW(hwnd,GWLP_USERDATA,reinterpret_cast<LONG_PTR>(self));self->w=hwnd;}
  return self?self->message(msg,wparam,lparam):DefWindowProcW(hwnd,msg,wparam,lparam);
 }
 LRESULT message(UINT msg,WPARAM wp,LPARAM lp){
  switch(msg){
  case WM_SIZE:width=LOWORD(lp);height=HIWORD(lp);resized=true;return 0;
  case WM_INPUT:{
   // Raw Input only for this viewer, never inject official game keys.
   UINT n=sizeof(RAWINPUT);RAWINPUT ri{};
   if(GetRawInputData(reinterpret_cast<HRAWINPUT>(lp),RID_INPUT,&ri,&n,sizeof(RAWINPUTHEADER))!=UINT(-1)&&
     ri.header.dwType==RIM_TYPEKEYBOARD&&GetForegroundWindow()==w&&!(ri.data.keyboard.Flags&RI_KEY_BREAK)){
    ++rawEvents;
    if(ri.data.keyboard.VKey==VK_ADD||ri.data.keyboard.VKey==VK_OEM_PLUS)zoom=std::min(1.6f,zoom+.05f);
    if(ri.data.keyboard.VKey==VK_SUBTRACT||ri.data.keyboard.VKey==VK_OEM_MINUS)zoom=std::max(.65f,zoom-.05f);
    if(ri.data.keyboard.VKey=='0')zoom=1;
   }
   return DefWindowProcW(w,msg,wp,lp);
  }
  case WM_KEYDOWN:if(wp==VK_ESCAPE)DestroyWindow(w);return 0;
  case WM_DESTROY:running=false;PostQuitMessage(0);return 0;
  default:return DefWindowProcW(w,msg,wp,lp);
  }
 }
 void readPipe(){
  for(unsigned i=0;i<12;++i){
   DWORD available=0;
   if(!PeekNamedPipe(pipe,nullptr,0,nullptr,&available,nullptr)){running=false;return;}
   if(!available)return;
   DWORD got=0;
   auto need=static_cast<DWORD>(std::min<size_t>(available,bytes.size()-have));
   if(!ReadFile(pipe,bytes.data()+have,need,&got,nullptr)||!got){running=false;return;}
   have+=got;
   if(have==bytes.size()){
    Frame f{};std::memcpy(&f,bytes.data(),sizeof(f));have=0;
    if(t3a::bridge::valid(f)){latest=f;last=Clock::now();live=true;}
   }
  }
 }
 ComPtr<ID3D11Buffer> makeBuffer(UINT size,D3D11_USAGE usage,const void* data=nullptr){
  D3D11_BUFFER_DESC desc{};desc.ByteWidth=size;desc.Usage=usage;desc.BindFlags=D3D11_BIND_VERTEX_BUFFER;
  if(usage==D3D11_USAGE_DYNAMIC)desc.CPUAccessFlags=D3D11_CPU_ACCESS_WRITE;
  D3D11_SUBRESOURCE_DATA init{};init.pSysMem=data;ComPtr<ID3D11Buffer> b;
  check(dev->CreateBuffer(&desc,data?&init:nullptr,&b));return b;
 }
 void init(){
  DXGI_SWAP_CHAIN_DESC d{};d.BufferDesc.Format=DXGI_FORMAT_R8G8B8A8_UNORM;d.SampleDesc.Count=1;d.BufferUsage=DXGI_USAGE_RENDER_TARGET_OUTPUT;
  d.BufferCount=2;d.OutputWindow=w;d.Windowed=TRUE;d.SwapEffect=DXGI_SWAP_EFFECT_DISCARD;
  check(D3D11CreateDeviceAndSwapChain(nullptr,D3D_DRIVER_TYPE_HARDWARE,nullptr,0,nullptr,0,D3D11_SDK_VERSION,&d,&swap,&dev,nullptr,&ctx));
  ComPtr<ID3DBlob> vb,pb;
  check(D3DCompile(shader,sizeof(shader)-1,nullptr,nullptr,nullptr,"vs","vs_4_0",0,0,&vb,nullptr));
  check(D3DCompile(shader,sizeof(shader)-1,nullptr,nullptr,nullptr,"ps","ps_4_0",0,0,&pb,nullptr));
  check(dev->CreateVertexShader(vb->GetBufferPointer(),vb->GetBufferSize(),nullptr,&vs));
  check(dev->CreatePixelShader(pb->GetBufferPointer(),pb->GetBufferSize(),nullptr,&ps));
  D3D11_INPUT_ELEMENT_DESC in[]={{"POSITION",0,DXGI_FORMAT_R32G32_FLOAT,0,0,D3D11_INPUT_PER_VERTEX_DATA,0},{"COLOR",0,DXGI_FORMAT_R32G32B32A32_FLOAT,0,8,D3D11_INPUT_PER_VERTEX_DATA,0}};
  check(dev->CreateInputLayout(in,2,vb->GetBufferPointer(),vb->GetBufferSize(),&layout));
  D3D11_RASTERIZER_DESC r{};r.FillMode=D3D11_FILL_SOLID;r.CullMode=D3D11_CULL_NONE;r.DepthClipEnable=TRUE;check(dev->CreateRasterizerState(&r,&raster));
  // Original T3A spectator decoration; official layouts remain in the official client.
  auto mesh=t3a::stadium(true,2);
  for(const auto& f:t3a::fans(0,1))mesh.disk(f.x,f.y,3.15f,{f.r,f.g,f.b,1},8);
  staticCount=static_cast<UINT>(mesh.vertices.size());
  staticMesh=makeBuffer(staticCount*sizeof(t3a::Vertex),D3D11_USAGE_IMMUTABLE,mesh.vertices.data());
  dynamicMesh=makeBuffer(capacity*sizeof(t3a::Vertex),D3D11_USAGE_DYNAMIC);
 }
 void resize(){
  ctx->OMSetRenderTargets(0,nullptr,nullptr);target.Reset();
  check(swap->ResizeBuffers(0,width,height,DXGI_FORMAT_UNKNOWN,0));
  ComPtr<ID3D11Texture2D> back;check(swap->GetBuffer(0,IID_PPV_ARGS(&back)));check(dev->CreateRenderTargetView(back.Get(),nullptr,&target));resized=false;
 }
 void draw(ID3D11Buffer* b,UINT count){
  UINT stride=sizeof(t3a::Vertex),offset=0;
  ctx->IASetVertexBuffers(0,1,&b,&stride,&offset);ctx->Draw(count,0);
 }
 void frame(){
  if(!width||!height)return;
  if(resized)resize();
  const float c[]={.05f,.06f,.08f,1};ctx->ClearRenderTargetView(target.Get(),c);
  auto* rt=target.Get();ctx->OMSetRenderTargets(1,&rt,nullptr);
  float s=std::min(width/1600.f,height/900.f);
  D3D11_VIEWPORT viewport{(width-1600*s)/2,(height-900*s)/2,1600*s,900*s,0,1};ctx->RSSetViewports(1,&viewport);
  ctx->RSSetState(raster.Get());ctx->IASetInputLayout(layout.Get());ctx->IASetPrimitiveTopology(D3D11_PRIMITIVE_TOPOLOGY_TRIANGLELIST);ctx->VSSetShader(vs.Get(),nullptr,0);ctx->PSSetShader(ps.Get(),nullptr,0);
  draw(staticMesh.Get(),staticCount);
  bool fresh=live&&Clock::now()-last<std::chrono::milliseconds(800);
  if(fresh){
   t3a::Mesh m;
   const float k=std::min(530/latest.hx,218/latest.hy)*zoom;
   for(unsigned i=0;i<latest.count;++i){
    const auto& d=latest.discs[i];float x=800+d.x*k,y=450+d.y*k,r=std::clamp(d.r*k,2.f,40.f);
    if(x<240||x>1360||y<215||y>685)continue;
    m.disk(x,y,r+1.5f,t3a::rgb(0x121820),24);m.disk(x,y,r,t3a::rgb(d.color),24);
   }
   if(!m.vertices.empty()&&m.vertices.size()<=capacity){D3D11_MAPPED_SUBRESOURCE data{};check(ctx->Map(dynamicMesh.Get(),0,D3D11_MAP_WRITE_DISCARD,0,&data));std::memcpy(data.pData,m.vertices.data(),m.vertices.size()*sizeof(t3a::Vertex));ctx->Unmap(dynamicMesh.Get(),0);draw(dynamicMesh.Get(),static_cast<UINT>(m.vertices.size()));}
  }
  check(swap->Present(1,0));
  if(Clock::now()-lastTitle>std::chrono::milliseconds(300)){
   lastTitle=Clock::now();
   std::wstring title=L"T3A D3D11 | Vista táctica experimental | ";
   if(fresh)title+=std::to_wstring(latest.red)+L" - "+std::to_wstring(latest.blue)+L" | "+std::to_wstring(latest.seconds)+L"s";
   else title+=L"Esperando cuadros de clips";
   title+=L" | Raw Input visor "+std::to_wstring(rawEvents)+L" | +/- zoom, Esc";
   SetWindowTextW(w,title.c_str());
  }
 }
public:
 int run(HINSTANCE h){
  pipe=GetStdHandle(STD_INPUT_HANDLE);if(!pipe||pipe==INVALID_HANDLE_VALUE||GetFileType(pipe)!=FILE_TYPE_PIPE)return 2;
  WNDCLASSW cls{};cls.lpfnWndProc=proc;cls.hInstance=h;cls.hCursor=LoadCursorW(nullptr,IDC_ARROW);cls.lpszClassName=L"T3A_D3D11_SnapshotViewer";RegisterClassW(&cls);
  w=CreateWindowExW(0,cls.lpszClassName,L"T3A D3D11",WS_OVERLAPPEDWINDOW,CW_USEDEFAULT,CW_USEDEFAULT,1000,620,nullptr,nullptr,h,this);if(!w)return 3;
  RECT rc{};GetClientRect(w,&rc);width=rc.right;height=rc.bottom;init();
  RAWINPUTDEVICE device{0x01,0x06,0,w};RegisterRawInputDevices(&device,1,sizeof(device));
  ShowWindow(w,SW_SHOWNOACTIVATE);
  while(running){MSG msg{};while(PeekMessageW(&msg,nullptr,0,0,PM_REMOVE)){if(msg.message==WM_QUIT){running=false;break;}TranslateMessage(&msg);DispatchMessageW(&msg);}
   if(!running)break;readPipe();if(!running)break;
   if(width&&height&&!IsIconic(w))frame();else Sleep(30);
  }
  if(w&&IsWindow(w))DestroyWindow(w);
  return 0;
 }
};
}
int WINAPI wWinMain(HINSTANCE h,HINSTANCE,PWSTR,int){
 try{Viewer v;return v.run(h);}catch(...){MessageBoxW(nullptr,L"No se pudo iniciar el visor gráfico D3D11. El cliente original sigue disponible.",L"T3A",MB_OK|MB_ICONERROR);return 1;}
}
