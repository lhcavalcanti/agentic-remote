"""Capture only the isolated debug sample's own AppKit view; no screen recording."""
from pathlib import Path
import re
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
preview = root / ".build/preview5/Agentic Remote.app"
for appearance in sys.argv[1:] or ["dark", "light"]:
    if appearance not in ("light", "dark"):
        raise ValueError(appearance)
    dest = root / ".build" / ("resize-" + appearance)
    dest.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest) as tmp:
        output = Path(tmp) / "windows.bin"
        log = Path(tmp) / "measurements.log"
        subprocess.run(["open", "-n", "-W", "--env", "SAMPLE_RESIZE=1",
                        "--env", "SAMPLE_LIGHT=" + str(int(appearance == "light")),
                        "--stdout", str(output), "--stderr", str(log), str(preview),
                        "--args", "--sample-preview"], check=True, timeout=100)
        captured = 0
        with output.open("rb") as stream:
            while header := stream.readline():
                label, length = header.decode().strip().split()
                assert re.fullmatch("[a-zA-Z]+", label) and 0 < int(length) < 30_000_000
                image = stream.read(int(length))
                assert image.startswith(b"\x89PNG") and len(image) == int(length)
                (dest / (label + ".png")).write_bytes(image)
                captured += 1
        lines = log.read_text().splitlines()
        (dest / "measurements.log").write_text("\n".join(lines) + "\n")
        print(appearance, len([s for s in lines if s.startswith("STEP ")]), "steps;", captured, "windows")
        print("\n".join(s for s in lines if s.startswith(("FAIL ", "PASS ", "missing "))))
        if "PASS same-window resize sweep" not in lines or any(s.startswith("FAIL ") for s in lines):
            raise SystemExit(1)
