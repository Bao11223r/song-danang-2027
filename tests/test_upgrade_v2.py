"""Run additive module tests in the existing CI without editing existing workflows."""
from pathlib import Path
import subprocess

def test_upgrade_v2_node():
    root = Path(__file__).resolve().parents[1]
    subprocess.run(["node", "--test", "upgrade-v2/tools.test.mjs", "upgrade-v2/agent.test.mjs"], cwd=root, check=True)
