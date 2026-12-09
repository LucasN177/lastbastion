"""UI icon starEmpty (unearned level star): same shape as star.py, dark slate, still visible on dark panels."""
import runpy
from pathlib import Path

runpy.run_path(str(Path(__file__).with_name("star.py")), init_globals={"EMPTY": True}, run_name="__main__")
