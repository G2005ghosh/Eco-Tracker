from pathlib import Path


ROOT = Path(__file__).parents[2]


def test_responsive_layout_contract_is_present():
    css = (ROOT / 'frontend' / 'src' / 'App.css').read_text(encoding='utf-8')
    assert '@media (max-width: 768px)' in css
    assert '.auth-inline-card' in css
    assert '.home-container' in css
    assert '.admin-container' in css
    assert '.navbar .nav-links.is-open' in css


def test_auth_pages_use_responsive_wrappers():
    for page in ('Login.jsx', 'Register.jsx'):
        source = (ROOT / 'frontend' / 'src' / 'pages' / page).read_text(encoding='utf-8')
        assert 'auth-inline-page' in source
        assert 'auth-inline-card' in source
