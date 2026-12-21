#include "CNativeASR.h"

#ifdef AGENTIC_ASR_SDK
#include "c-api.h"
#include <memory>
#include <string>

struct ASRSession {
    const SherpaOnnxOnlineRecognizer *online = nullptr;
    const SherpaOnnxOnlineStream *stream = nullptr;
    const SherpaOnnxOfflineRecognizer *offline = nullptr;
    std::string text;
    ~ASRSession() {
        if (stream) SherpaOnnxDestroyOnlineStream(stream);
        if (online) SherpaOnnxDestroyOnlineRecognizer(online);
        if (offline) SherpaOnnxDestroyOfflineRecognizer(offline);
    }
};

int asr_available() { return 1; }

ASRSession *asr_create(const char *encoder, const char *decoder, const char *joiner,
                       const char *tokens, int streaming, int features, int threads) try {
    std::unique_ptr<ASRSession> s(new ASRSession);
    if (streaming) {
        SherpaOnnxOnlineRecognizerConfig config{};
        config.feat_config = {16000, features};
        config.model_config.transducer = {encoder, decoder, joiner};
        config.model_config.tokens = tokens;
        config.model_config.num_threads = threads;
        config.model_config.provider = "cpu";
        config.decoding_method = "greedy_search";
        s->online = SherpaOnnxCreateOnlineRecognizer(&config);
        if (!s->online) return nullptr;
        s->stream = SherpaOnnxCreateOnlineStream(s->online);
        if (!s->stream) return nullptr;
    } else {
        SherpaOnnxOfflineRecognizerConfig config{};
        config.feat_config = {16000, features};
        config.model_config.transducer = {encoder, decoder, joiner};
        config.model_config.tokens = tokens;
        config.model_config.num_threads = threads;
        config.model_config.provider = "cpu";
        config.model_config.model_type = "nemo_transducer";
        config.decoding_method = "greedy_search";
        s->offline = SherpaOnnxCreateOfflineRecognizer(&config);
        if (!s->offline) return nullptr;
    }
    return s.release();
} catch (...) { return nullptr; }

template <class T> using Owned = std::unique_ptr<const T, void (*)(const T *)>;

const char *asr_decode(ASRSession *s, const float *samples, int32_t count, int final) try {
    if (s->online) {
        SherpaOnnxOnlineStreamAcceptWaveform(s->stream, 16000, samples, count);
        if (final) SherpaOnnxOnlineStreamInputFinished(s->stream);
        while (SherpaOnnxIsOnlineStreamReady(s->online, s->stream))
            SherpaOnnxDecodeOnlineStream(s->online, s->stream);
        Owned<SherpaOnnxOnlineRecognizerResult> result(
            SherpaOnnxGetOnlineStreamResult(s->online, s->stream), SherpaOnnxDestroyOnlineRecognizerResult);
        if (!result || !result->text) return nullptr;
        s->text = result->text;
    } else {
        Owned<SherpaOnnxOfflineStream> window(
            SherpaOnnxCreateOfflineStream(s->offline), SherpaOnnxDestroyOfflineStream);
        if (!window) return nullptr;
        SherpaOnnxAcceptWaveformOffline(window.get(), 16000, samples, count);
        SherpaOnnxDecodeOfflineStream(s->offline, window.get());
        Owned<SherpaOnnxOfflineRecognizerResult> result(
            SherpaOnnxGetOfflineStreamResult(window.get()), SherpaOnnxDestroyOfflineRecognizerResult);
        if (!result || !result->json) return nullptr;
        s->text = result->json;
    }
    return s->text.c_str();
} catch (...) { return nullptr; }

void asr_destroy(ASRSession *s) { delete s; }
#else
int asr_available() { return 0; }
ASRSession *asr_create(const char *, const char *, const char *, const char *, int, int, int) { return nullptr; }
const char *asr_decode(ASRSession *, const float *, int32_t, int) { return nullptr; }
void asr_destroy(ASRSession *) {}
#endif
