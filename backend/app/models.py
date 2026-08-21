from bson import ObjectId

def serialize_doc(doc):
    """Converts MongoDB BSON document to a JSON-serializable dictionary."""
    if not doc:
        return None
    doc["_id"] = str(doc["_id"])
    if "userId" in doc and isinstance(doc["userId"], ObjectId):
        doc["userId"] = str(doc["userId"])
    # Followers are internal subscription data and must not be exposed publicly.
    doc.pop("followerIds", None)
    return doc

def serialize_list(cursor):
    """Converts MongoDB cursor list to JSON-serializable dictionaries."""
    return [serialize_doc(doc) for doc in cursor]
