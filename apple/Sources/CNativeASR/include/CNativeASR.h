#pragma once
#include <stdint.h>
#include <stddef.h>
#include <sys/types.h>

#ifdef __cplusplus
extern "C" {
#endif

// The system SDK exports libarchive but not its headers. Use only its public
// read API. Extraction paths and output files are never delegated to libarchive.
struct archive;
struct archive_entry;
struct archive *archive_read_new(void);
int archive_read_support_filter_bzip2(struct archive *);
int archive_read_support_format_tar(struct archive *);
int archive_read_open_filename(struct archive *, const char *, size_t);
int archive_read_next_header(struct archive *, struct archive_entry **);
int archive_read_free(struct archive *);
ssize_t archive_read_data(struct archive *, void *, size_t);
const char *archive_entry_pathname(struct archive_entry *);
const char *archive_entry_hardlink(struct archive_entry *);
const char *archive_entry_symlink(struct archive_entry *);
mode_t archive_entry_filetype(struct archive_entry *);
int64_t archive_entry_size(struct archive_entry *);

typedef struct ASRSession ASRSession;
int asr_available(void);
ASRSession *asr_create(const char *encoder, const char *decoder, const char *joiner,
                       const char *tokens, int streaming, int features, int threads);
// Online text or offline timed-token JSON. Valid until the next session call.
const char *asr_decode(ASRSession *, const float *, int32_t count, int final);
void asr_destroy(ASRSession *);

#ifdef __cplusplus
}
#endif
