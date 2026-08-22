
with open('backend/app/routes/issue_routes.py', 'r', encoding='utf-8') as f:
    code = f.read()

code = code.replace(
'''        with urllib.request.urlopen(ollama_req, timeout=60) as resp:
            ollama_resp = _json.loads(resp.read().decode('utf-8'))''',
'''        try:
            with urllib.request.urlopen(ollama_req, timeout=60) as resp:
                ollama_resp = _json.loads(resp.read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return jsonify({'error': 'The LLaVA AI model is currently being downloaded in the background. Please wait a few minutes and try again.'}), 503
            raise e'''
)

with open('backend/app/routes/issue_routes.py', 'w', encoding='utf-8') as f:
    f.write(code)

