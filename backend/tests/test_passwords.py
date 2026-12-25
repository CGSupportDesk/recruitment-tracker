from backend.app.services.passwords import hash_password, needs_rehash, verify_password


def test_password_helpers_hash_and_verify():
    encoded = hash_password('Kris235!')

    assert verify_password('Kris235!', encoded)
    assert not verify_password('wrong', encoded)
    assert not needs_rehash(encoded)


def test_password_helpers_request_rehash_for_stronger_legacy_cost():
    encoded = '$2b$12$C6UzMDM.H6dfI/f/IKcEe.3eM6O7zY8mYvQx9sK5G7Y2XbC8M4Z8e'

    assert needs_rehash(encoded)
