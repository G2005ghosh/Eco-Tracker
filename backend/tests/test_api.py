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
    test_client, _database = client
    assert register(test_client).status_code == 201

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


def test_create_and_update_issue(client):
    test_client, _database = client
    register(test_client)
    _response, token = login(test_client)

    created = test_client.post('/api/issues', headers=auth(token), json={
        'title': 'Overflowing bin',
        'lat': 22.57,
        'lng': 88.36,
        'imageUrl': 'https://example.com/photo.jpg',
    })
    assert created.status_code == 201
    issue_id = created.get_json()['_id']

    updated = test_client.patch(
        f'/api/issues/{issue_id}',
        headers=auth(token),
        json={'status': 'In Progress'},
    )
    assert updated.status_code == 200
    assert updated.get_json()['status'] == 'In Progress'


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


def test_admin_can_delete_user(client):
    test_client, database = client
    register(test_client)
    database.users.documents[0]['role'] = 'admin'
    register(test_client, email='other@example.com')
    _response, token = login(test_client)
    other_id = str(database.users.documents[1]['_id'])

    response = test_client.delete(f'/api/users/{other_id}', headers=auth(token))
    assert response.status_code == 200
