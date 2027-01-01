import os
from pathlib import Path
import sys


BACKEND_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND_DIR))
sys.path.insert(0, str(BACKEND_DIR / "tests"))

from server import run_server  # noqa: E402


if __name__ == "__main__":
    os.environ.setdefault("AGROGUIDE_HOST", "0.0.0.0")
    os.environ.setdefault("AGROGUIDE_PORT", os.environ.get("PORT", "8000"))
    run_server(
        host=os.environ["AGROGUIDE_HOST"],
        port=int(os.environ["AGROGUIDE_PORT"]),
    )
