#include "gpu-metrics.hpp"
int main(){
 using namespace t3a::gpu;
 if(!validCrop({8,32,1920,1080},1936,1120))return 1;
 if(validCrop({-1,0,20,20},20,20)||validCrop({0,0,21,20},20,20)||validCrop({1,0,20,20},20,20))return 2;
 Counters c;c.received();c.received();c.shown();c.skipped();c.key();
 if(c.source!=2||c.presented!=1||c.dropped!=1||c.raw!=1)return 3;
 if(rate(1100,1)!=1100||rate(10,2)!=5||rate(0,0)!=0)return 4;
 return 0;
}
