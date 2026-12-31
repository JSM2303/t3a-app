// T3A: one-shot keyboard accessibility configuration. No hook, injection or polling.
#include <windows.h>
#include <cerrno>
#include <cstdio>
#include <cstdlib>
#include <cwchar>
#include <limits>

template<class T>
static bool number(const wchar_t* s, T& v, unsigned long long max) {
    if (!s || !*s) return false;
    for (auto p=s; *p; ++p) if (*p<L'0' || *p>L'9') return false;
    errno=0;
    wchar_t* end=nullptr;
    const auto n=std::wcstoull(s,&end,10);
    if (errno || !end || *end || n>max) return false;
    v=static_cast<T>(n);
    return true;
}
static bool read(FILTERKEYS& f) {
    f={};
    f.cbSize=sizeof(f);
    return SystemParametersInfoW(SPI_GETFILTERKEYS,sizeof(f),&f,0)!=FALSE;
}
static void output(const FILTERKEYS& f) {
    std::printf("{\"flags\":%lu,\"wait\":%lu,\"delay\":%lu,\"repeat\":%lu,\"bounce\":%lu}\n",
        static_cast<unsigned long>(f.dwFlags),static_cast<unsigned long>(f.iWaitMSec),
        static_cast<unsigned long>(f.iDelayMSec),static_cast<unsigned long>(f.iRepeatMSec),
        static_cast<unsigned long>(f.iBounceMSec));
}
int wmain(int argc,wchar_t** argv) {
    FILTERKEYS f{};
    if (argc==2 && std::wcscmp(argv[1],L"read")==0) {
        if (!read(f)) return 2;
        output(f);
        return 0;
    }
    if (argc!=7 || std::wcscmp(argv[1],L"set")!=0) return 1;
    f.cbSize=sizeof(f);
    if (!number(argv[2],f.dwFlags,(std::numeric_limits<DWORD>::max)()) ||
        !number(argv[3],f.iWaitMSec,20000) || !number(argv[4],f.iDelayMSec,20000) ||
        !number(argv[5],f.iRepeatMSec,20000) || !number(argv[6],f.iBounceMSec,20000)) return 1;
    // Session-level change only. Do not write the user's permanent profile/registry.
    if (!SystemParametersInfoW(SPI_SETFILTERKEYS,sizeof(f),&f,SPIF_SENDCHANGE)) return 3;
    FILTERKEYS actual{};
    if (!read(actual)) return 4;
    output(actual);
    return 0;
}
