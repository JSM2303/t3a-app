#pragma once
#include "match.hpp"
#include <array>
#include <string>
#include <sstream>
namespace t3a {
struct Profile {
 std::wstring name=L"Jugador T3A";
 int number=23, color=0;
};
inline std::wstring cleanName(std::wstring s){
 for(auto& ch:s)if(ch<32||ch==127||ch==L'"'||ch==L'='||ch==L';')ch=L' ';
 auto a=s.find_first_not_of(L' '),b=s.find_last_not_of(L' ');
 if(a==std::wstring::npos)return L"Jugador T3A";
 return s.substr(a,std::min<size_t>(24,b-a+1));
}
inline constexpr std::array<unsigned,6> avatarColors={0xa83346,0x3975ae,0x28836b,0x8652ae,0xd49b39,0x4d5665};
inline constexpr const wchar_t* surfaceNames[]={L"Césped verde",L"Futsal gris",L"Pista azul",L"Césped oscuro"};
inline constexpr const wchar_t* ballNames[]={L"Clásico",L"Amarillo",L"Naranja",L"Blanco"};
inline constexpr const wchar_t* crowdNames[]={L"Rojo / azul",L"Granate / crema",L"Verde / blanco",L"Violeta / dorado"};
struct Appearance {int surface=0,ball=0,stands=0;bool sound=true;int volume=100;int accent=0,font=0,theme=0,lineWidth=2,density=2;bool menuMotion=true;};
struct SessionStats {
 int attempts=0,contacts=0;
 double distance=0;
 // The same accumulator/tick semantics as Match::advance, with telemetry
 // evaluated at the exact simulation step rather than render frequency.
 bool tick(Match& m,Keys keys){
   const bool playing=!m.goalSide&&!m.paused;
   const Vec before=m.player;
   const bool pending=playing&&m.kickPending;
   const Vec ballBefore=m.ball;
   m.tick(keys);
   if(playing)distance+=length(m.player-before);
   if(pending){++attempts;if(length(ballBefore-m.player)<=playerRadius+ballRadius+10){++contacts;return true;}}
   return false;
 }
 bool advance(Match& m,Keys keys,double seconds){
  if(m.paused){m.accumulator=0;m.kickPending=false;return false;}
  m.accumulator+=std::clamp(seconds,0.0,.05);
  bool kicked=false;
  while(m.accumulator>=stepSeconds){kicked=tick(m,keys)||kicked;m.accumulator-=stepSeconds;}
  return kicked;
 }
};
struct SessionRecord {int seconds=0,red=0,blue=0,attempts=0,contacts=0,distance=0;};
inline SessionRecord record(const Match& m,const SessionStats& s){
 return {static_cast<int>(m.time),m.red,m.blue,s.attempts,s.contacts,static_cast<int>(s.distance)};
}
inline bool nonempty(const SessionRecord& r){return r.seconds>0||r.red+r.blue>0||r.attempts>0;}
inline void appendRecord(std::vector<SessionRecord>& history,SessionRecord r){
 if(!nonempty(r))return;
 history.insert(history.begin(),r);if(history.size()>12)history.resize(12);
}
inline std::wstring encodeRecord(SessionRecord r){
 return std::to_wstring(r.seconds)+L" "+std::to_wstring(r.red)+L" "+std::to_wstring(r.blue)+L" "+std::to_wstring(r.attempts)+L" "+std::to_wstring(r.contacts)+L" "+std::to_wstring(r.distance);
}
inline bool decodeRecord(const std::wstring& str,SessionRecord& r){
 std::wistringstream in(str);SessionRecord x;wchar_t extra{};
 if(!(in>>x.seconds>>x.red>>x.blue>>x.attempts>>x.contacts>>x.distance)||(in>>extra))return false;
 if(x.seconds<0||x.red<0||x.blue<0||x.attempts<0||x.contacts<0||x.contacts>x.attempts||x.distance<0)return false;
 r=x;return nonempty(x);
}
inline std::wstring duration(int seconds){return std::to_wstring(seconds/60)+L"m "+std::to_wstring(seconds%60)+L"s";}
}
