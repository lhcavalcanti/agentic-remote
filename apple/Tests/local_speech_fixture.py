"""Run the synthetic local-speech checks without a server, audio device or model."""
import subprocess
import sys

subprocess.run([sys.argv[1], "--local-speech"], check=True, timeout=15)
print("PASS local speech: model consent, editable drafts, cancellation, Oracle Ask playback")
