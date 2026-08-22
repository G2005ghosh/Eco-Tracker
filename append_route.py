with open('backend/app/routes/issue_routes.py', 'a', encoding='utf-8') as f:
    f.write('''

@issue_bp.route('/ai-analyze', methods=['POST'])
@token_required
def ai_analyze_image(current_user):
    import base64, urllib.request, json as _json
    data = request.get_json() or {}
    image_url = data.get('imageUrl', '')
    if not image_url:
        return jsonify({'error': 'No image URL provided'}), 400

    try:
        if image_url.startswith('data:image'):
            header, b64data = image_url.split(',', 1)
            image_b64 = b64data
        else:
            req = urllib.request.Request(image_url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=10) as resp:
                image_bytes = resp.read()
            image_b64 = base64.b64encode(image_bytes).decode('utf-8')

        prompt = 'You are an environmental issue classifier. Look at this image and respond ONLY with a JSON object in this exact format: {"category": "<one of: Waste, Infrastructure, Water, Public Property, Other>", "severity": "<one of: Low, Medium, High, Critical>", "reason": "<one short sentence explaining your choice>"}'

        ollama_payload = _json.dumps({
            'model': 'llava',
            'prompt': prompt,
            'images': [image_b64],
            'stream': False
        }).encode('utf-8')

        ollama_req = urllib.request.Request(
            'http://localhost:11434/api/generate',
            data=ollama_payload,
            headers={'Content-Type': 'application/json'},
            method='POST'
        )
        with urllib.request.urlopen(ollama_req, timeout=60) as resp:
            ollama_resp = _json.loads(resp.read().decode('utf-8'))

        raw_text = ollama_resp.get('response', '{}').strip()
        if '```' in raw_text:
            raw_text = raw_text.split('```')[1].replace('json', '').strip()
        result = _json.loads(raw_text)

        category = result.get('category', 'Other')
        severity = result.get('severity', 'Medium')

        return jsonify({
            'category': category,
            'severity': severity,
            'reason': result.get('reason', '')
        }), 200

    except Exception as e:
        print(f'AI analyze error: {e}')
        return jsonify({'error': str(e)}), 500
''')
