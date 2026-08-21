import io

import jwt


def register(client, name='Citizen', email='citizen@example.com', password='StrongPass1'):
    return client.post('/api/auth/register', json={
        'name': name,
        'email': email,
        'password': password,
    })


def login(client, email='citizen@example.com', password='StrongPass1'):
    response = client.post('/api/auth/login', json={
        'email': email,
        'password': password,
    })
    return response, response.get_json()['token']


def auth(token):
    return {'Authorization': f'Bearer {token}'}


def test_registration_and_login(client):
    test_client, database = client
    response = test_client.post('/api/auth/register', json={
        'name': 'Citizen',
        'email': 'citizen@example.com',
        'password': 'StrongPass1',
        'role': 'admin',
    })
    assert response.status_code == 201
    assert database.users.documents[0]['role'] == 'user'

    response, token = login(test_client)
    assert response.status_code == 200
    assert token


def test_registration_rejects_weak_password(client):
    test_client, _database = client
    response = register(test_client, password='password')
    assert response.status_code == 400
    assert 'uppercase' in response.get_json()['error']


def test_invalid_and_expired_tokens_are_rejected(client):
    test_client, _database = client
    invalid = test_client.get('/api/issues/my-reports', headers=auth('not-a-token'))
    assert invalid.status_code == 401

    expired = jwt.encode({'user_id': '507f1f77bcf86cd799439011', 'exp': 1}, 'test-secret', algorithm='HS256')
    response = test_client.get('/api/issues/my-reports', headers=auth(expired))
    assert response.status_code == 401


def test_admin_only_users_route(client):
    test_client, database = client
    register(test_client)
    _response, token = login(test_client)
    denied = test_client.get('/api/users', headers=auth(token))
    assert denied.status_code == 403

    database.users.documents[0]['role'] = 'admin'
    response, admin_token = login(test_client)
    assert response.status_code == 200
    assert test_client.get('/api/users', headers=auth(admin_token)).status_code == 200


def test_only_admins_can_update_issues(client):
    test_client, database = client
    register(test_client)
    _response, token = login(test_client)

    created = test_client.post('/api/issues', headers=auth(token), json={
        'title': 'Overflowing bin',
        'details': {'wasteType': 'Household waste'},
        'lat': 22.57,
        'lng': 88.36,
        'imageUrl': 'https://example.com/photo.jpg',
    })
    assert created.status_code == 201
    issue_id = created.get_json()['_id']

    denied = test_client.patch(
        f'/api/issues/{issue_id}',
        headers=auth(token),
        json={'status': 'In Progress'},
    )
    assert denied.status_code == 403

    database.users.documents[0]['role'] = 'admin'
    _response, admin_token = login(test_client)
    updated = test_client.patch(
        f'/api/issues/{issue_id}',
        headers=auth(admin_token),
        json={'status': 'In Progress', 'adminNote': 'Assigned to sanitation team'},
    )
    assert updated.status_code == 200
    assert updated.get_json()['status'] == 'In Progress'

    missing_note = test_client.patch(
        f'/api/issues/{issue_id}',
        headers=auth(admin_token),
        json={'status': 'Resolved'},
    )
    assert missing_note.status_code == 400

    resolved = test_client.patch(
        f'/api/issues/{issue_id}',
        headers=auth(admin_token),
        json={'status': 'Resolved', 'adminNote': 'Waste has been cleared.'},
    )
    assert resolved.status_code == 200
    assert resolved.get_json()['resolutionNote'] == 'Waste has been cleared.'


def test_invalid_image_is_rejected(client):
    test_client, _database = client
    register(test_client)
    _response, token = login(test_client)
    response = test_client.post('/api/issues', headers=auth(token), json={
        'title': 'Invalid image',
        'lat': 22.57,
        'lng': 88.36,
        'imageUrl': 'javascript:alert(1)',
    })
    assert response.status_code == 400


def test_base64_image_is_rejected(client):
    test_client, _database = client
    register(test_client)
    _response, token = login(test_client)
    response = test_client.post('/api/issues', headers=auth(token), json={
        'title': 'Embedded image',
        'lat': 22.57,
        'lng': 88.36,
        'imageUrl': 'data:image/png;base64,aGVsbG8=',
    })
    assert response.status_code == 400


def test_image_upload_returns_a_file_url(client, tmp_path):
    test_client, _database = client
    test_client.application.config['UPLOAD_FOLDER'] = str(tmp_path)
    register(test_client)
    _response, token = login(test_client)
    response = test_client.post(
        '/api/issues/upload-image',
        headers=auth(token),
        data={'image': (io.BytesIO(b'\x89PNG\r\n\x1a\nimage-data'), 'evidence.png')},
        content_type='multipart/form-data',
    )
    assert response.status_code == 201
    assert response.get_json()['imageUrl'].endswith('.png')


def test_duplicate_reports_can_be_followed_and_surface_updates(client):
    test_client, database = client
    register(test_client)
    _response, token = login(test_client)
    payload = {
        'title': 'Overflowing waste bin',
        'category': 'Waste',
        'details': {'wasteType': 'Household waste'},
        'lat': 22.57,
        'lng': 88.36,
    }
    created = test_client.post('/api/issues', headers=auth(token), json=payload)
    assert created.status_code == 201
    issue_id = created.get_json()['_id']

    duplicate = test_client.get('/api/issues/duplicates', headers=auth(token), query_string=payload)
    assert duplicate.status_code == 200
    assert duplicate.get_json()['_id'] == issue_id

    rejected = test_client.post('/api/issues', headers=auth(token), json=payload)
    assert rejected.status_code == 409

    followed = test_client.post(f'/api/issues/{issue_id}/follow', headers=auth(token))
    assert followed.status_code == 200

    database.users.documents[0]['role'] = 'admin'
    _response, admin_token = login(test_client)
    status_change = test_client.patch(
        f'/api/admin/issues/{issue_id}/status',
        headers=auth(admin_token),
        json={'status': 'In Progress', 'message': 'Cleanup team assigned'},
    )
    assert status_change.status_code == 200

    notifications = test_client.get('/api/issues/notifications', headers=auth(admin_token))
    assert notifications.status_code == 200
    assert notifications.get_json()[0]['statusHistory'][-1]['message'] == 'Cleanup team assigned'


def test_admin_can_delete_user(client):
    test_client, database = client
    register(test_client)
    database.users.documents[0]['role'] = 'admin'
    register(test_client, email='other@example.com')
    _response, token = login(test_client)
    other_id = str(database.users.documents[1]['_id'])

    response = test_client.delete(f'/api/users/{other_id}', headers=auth(token))
    assert response.status_code == 200


def test_admin_can_suspend_and_reactivate_user(client):
    test_client, database = client
    register(test_client)
    database.users.documents[0]['role'] = 'admin'
    register(test_client, email='other@example.com')
    _response, admin_token = login(test_client)
    other_id = str(database.users.documents[1]['_id'])

    suspended = test_client.patch(
        f'/api/users/{other_id}/suspension', headers=auth(admin_token), json={'suspended': True}
    )
    assert suspended.status_code == 200
    blocked_login = test_client.post('/api/auth/login', json={'email': 'other@example.com', 'password': 'StrongPass1'})
    assert blocked_login.status_code == 403

    reactivated = test_client.patch(
        f'/api/users/{other_id}/suspension', headers=auth(admin_token), json={'suspended': False}
    )
    assert reactivated.status_code == 200
    assert test_client.post('/api/auth/login', json={'email': 'other@example.com', 'password': 'StrongPass1'}).status_code == 200


def test_user_suspension_preflight_allows_frontend_origin(client):
    test_client, _database = client
    response = test_client.options(
        '/api/users/507f1f77bcf86cd799439011/suspension',
        headers={
            'Origin': 'http://localhost:5173',
            'Access-Control-Request-Method': 'PATCH',
        },
    )
    assert response.status_code == 200
    assert response.headers['Access-Control-Allow-Origin'] == 'http://localhost:5173'
