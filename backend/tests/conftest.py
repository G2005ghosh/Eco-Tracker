import importlib.util
from pathlib import Path

import pymongo
import pytest
from bson import ObjectId


class FakeResult:
    def __init__(self, inserted_id=None, matched_count=0, deleted_count=0):
        self.inserted_id = inserted_id
        self.matched_count = matched_count
        self.deleted_count = deleted_count


class FakeCursor(list):
    def sort(self, *_args, **_kwargs):
        return self


class FakeCollection:
    def __init__(self):
        self.documents = []

    @staticmethod
    def _matches(document, query):
        for key, value in query.items():
            actual = document.get(key)
            if isinstance(value, dict) and '$ne' in value:
                if str(actual) == str(value['$ne']):
                    return False
            elif isinstance(actual, list):
                if not any(str(item) == str(value) for item in actual):
                    return False
            elif str(actual) != str(value):
                return False
        return True

    def find_one(self, query, projection=None):
        document = next((doc for doc in self.documents if self._matches(doc, query)), None)
        if document is None:
            return None
        result = dict(document)
        if projection:
            for key, enabled in projection.items():
                if enabled == 0:
                    result.pop(key, None)
        return result

    def find(self, query=None, projection=None):
        query = query or {}
        results = [dict(doc) for doc in self.documents if self._matches(doc, query)]
        if projection:
            for result in results:
                for key, enabled in projection.items():
                    if enabled == 0:
                        result.pop(key, None)
        return FakeCursor(results)

    def insert_one(self, document):
        stored = dict(document)
        stored.setdefault('_id', ObjectId())
        self.documents.append(stored)
        return FakeResult(inserted_id=stored['_id'])

    def update_one(self, query, update):
        document = next((doc for doc in self.documents if self._matches(doc, query)), None)
        if document is None:
            return FakeResult()
        document.update(update.get('$set', {}))
        for key, value in update.get('$addToSet', {}).items():
            document.setdefault(key, [])
            if value not in document[key]:
                document[key].append(value)
        for key, value in update.get('$push', {}).items():
            document.setdefault(key, []).append(value)
        return FakeResult(matched_count=1)

    def find_one_and_update(self, query, update, return_document=None):
        document = next((doc for doc in self.documents if self._matches(doc, query)), None)
        if document is None:
            return None
        self.update_one(query, update)
        return dict(document)

    def delete_one(self, query):
        for index, document in enumerate(self.documents):
            if self._matches(document, query):
                self.documents.pop(index)
                return FakeResult(deleted_count=1)
        return FakeResult()


class FakeDB:
    def __init__(self):
        self.users = FakeCollection()
        self.issues = FakeCollection()


class FakeMongoClient:
    """Prevents tests from attempting a real database connection during import."""

    class Admin:
        @staticmethod
        def command(_command):
            return {'ok': 1}

    admin = Admin()

    def __init__(self, *_args, **_kwargs):
        pass

    def __getitem__(self, _name):
        return FakeDB()


@pytest.fixture()
def client(monkeypatch):
    backend_root = Path(__file__).parents[1]
    monkeypatch.syspath_prepend(str(backend_root))
    monkeypatch.setattr(pymongo, 'MongoClient', FakeMongoClient)
    monkeypatch.setenv('JWT_SECRET_KEY', 'test-secret-for-automated-tests-only')
    module_path = Path(__file__).parents[1] / 'run.py'
    if not module_path.exists():
        module_path = Path(__file__).parents[1] / 'app.py'
    spec = importlib.util.spec_from_file_location('ecotracker_entrypoint', module_path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)

    database = FakeDB()
    module.app.db = database
    module.app.config['SECRET_KEY'] = 'test-secret'
    module.app.config['JWT_SECRET_KEY'] = 'test-secret'
    module.app.config.pop('DB_ERROR', None)
    from app.extensions import limiter
    with module.app.app_context():
        limiter.reset()

    with module.app.test_client() as test_client:
        yield test_client, database
