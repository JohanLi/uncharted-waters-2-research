/* Plays a log of OPL2 register writes (sound.py's opl.bin: records of a
   uint32 timer interrupt, a register, and a value, in order) through
   Nuked-OPL3 at the chip's own rate, and writes a 16-bit stereo WAV.
   Usage: render-music log start end divisor out.wav
   Interrupts come 1193182 / divisor times a second; each write goes in
   before the samples of the interrupt it follows. The WAV runs from
   interrupt `start` to `end`; the chip runs from the first. */
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include "opl3.h"

#define RATE 49716

static void put32(FILE *f, uint32_t v) { fwrite(&v, 4, 1, f); }
static void put16(FILE *f, uint16_t v) { fwrite(&v, 2, 1, f); }

int main(int argc, char **argv) {
    if (argc < 6) return 1;
    FILE *in = fopen(argv[1], "rb");
    long start = atol(argv[2]), end = atol(argv[3]);
    double divisor = atof(argv[4]);
    FILE *out = fopen(argv[5], "wb");
    static opl3_chip chip;
    OPL3_Reset(&chip, RATE);
    double per = RATE * divisor / 1193182.0, due = 0;
    unsigned char rec[6];
    int have = fread(rec, 1, 6, in) == 6;
    uint32_t frames = 0;
    fwrite("RIFF\0\0\0\0WAVEfmt ", 1, 16, out);
    put32(out, 16); put16(out, 1); put16(out, 2); put32(out, RATE);
    put32(out, RATE * 4); put16(out, 4); put16(out, 16);
    fwrite("data\0\0\0\0", 1, 8, out);
    int16_t buf[2];
    for (long i = 0; i < end; i++) {
        while (have && (long)(rec[0] | rec[1] << 8 | rec[2] << 16 | (uint32_t)rec[3] << 24) <= i) {
            OPL3_WriteRegBuffered(&chip, rec[4], rec[5]);
            have = fread(rec, 1, 6, in) == 6;
        }
        due += per;
        while (due >= 1) {
            OPL3_Generate(&chip, buf);
            if (i >= start) { fwrite(buf, 2, 2, out); frames++; }
            due -= 1;
        }
    }
    fseek(out, 4, SEEK_SET); put32(out, 36 + frames * 4);
    fseek(out, 40, SEEK_SET); put32(out, frames * 4);
    fclose(out);
    return 0;
}
