// Reads one sentence per line and writes it back as sound: a 4 byte length, then a wav file.
// It is its own small program so the voice only uses memory while it is needed. See voice.sh for where its files come from.
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "sherpa-onnx/c-api/c-api.h"

static void u32(uint8_t *p, uint32_t v) { for (int i = 0; i < 4; i++) p[i] = v >> (8 * i); }
static char *join(const char *d, const char *f) { char *s = malloc(strlen(d) + strlen(f) + 2); sprintf(s, "%s/%s", d, f); return s; }

int main(int n, char **a) {
    if (n < 4) return 2;   // speak <folder> <voice number> <speed>
    SherpaOnnxOfflineTtsConfig c; memset(&c, 0, sizeof c);
    c.model.kokoro.model = join(a[1], "model.int8.onnx"); c.model.kokoro.voices = join(a[1], "voices.bin");
    c.model.kokoro.tokens = join(a[1], "tokens.txt"); c.model.kokoro.data_dir = join(a[1], "espeak-ng-data");
    c.model.kokoro.lexicon = join(a[1], "lexicon-gb-en.txt"); c.model.kokoro.length_scale = 1;
    c.model.num_threads = 3; c.model.provider = "cpu"; c.max_num_sentences = 1; c.silence_scale = 0.2f;
    const SherpaOnnxOfflineTts *t = SherpaOnnxCreateOfflineTts(&c);
    if (!t) return 1;
    char line[2048];
    while (fgets(line, sizeof line, stdin)) {
        line[strcspn(line, "\n")] = 0;
        const SherpaOnnxGeneratedAudio *s = line[0] ? SherpaOnnxOfflineTtsGenerate(t, line, atoi(a[2]), atof(a[3])) : NULL;
        uint32_t bytes = s && s->n > 0 ? s->n * 2 : 0, all = bytes ? bytes + 44 : 0;
        uint8_t head[48]; u32(head, all);
        if (!all) { fwrite(head, 1, 4, stdout); fflush(stdout); if (s) SherpaOnnxDestroyOfflineTtsGeneratedAudio(s); continue; }
        memcpy(head + 4, "RIFF    WAVEfmt ", 16); u32(head + 8, bytes + 36); u32(head + 20, 16); u32(head + 24, 1 | 1 << 16);
        u32(head + 28, s->sample_rate); u32(head + 32, s->sample_rate * 2); u32(head + 36, 2 | 16 << 16); memcpy(head + 40, "data", 4); u32(head + 44, bytes);
        fwrite(head, 1, 48, stdout);
        for (int i = 0; i < s->n; i++) { float x = s->samples[i]; x = x > 1 ? 1 : x < -1 ? -1 : x; int16_t v = (int16_t)(x * 32767); fwrite(&v, 2, 1, stdout); }
        fflush(stdout); SherpaOnnxDestroyOfflineTtsGeneratedAudio(s);
    }
    SherpaOnnxDestroyOfflineTts(t);
    return 0;
}
