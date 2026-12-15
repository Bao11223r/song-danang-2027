import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import pytest
from harness import App, WORKER

@pytest.fixture(scope="session")
def app():
    a = App()
    yield a
    a.close()

@pytest.fixture
def onboarded(app, request):
    """Người dùng đã làm quen xong (đi làm, 4 người, máy bay)."""
    app.drop_old()
    return app.new_user("t" + str(abs(hash(request.node.name)) % 10**8), WORKER)

@pytest.fixture(autouse=True)
def no_js_errors(app):
    app.errors.clear()
    yield
    assert not app.errors, "Lỗi JavaScript: " + " | ".join(app.errors)
