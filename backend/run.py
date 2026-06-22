"""Dev launcher: `python run.py` starts uvicorn on :8000.

By default auto-reload is disabled to avoid watchdog subprocesses
that can consume significant CPU on some machines (notably Windows).
Set the environment variable `DEV_RELOAD=1` to enable reload when
you explicitly want it during development.
"""
import os
import uvicorn


def _truthy_env(name: str) -> bool:
    v = os.getenv(name, "0")
    return v.lower() in ("1", "true", "yes")


if __name__ == "__main__":
    reload = _truthy_env("DEV_RELOAD")
    uvicorn.run("src.main:app", host="127.0.0.1", port=8000, reload=reload)
