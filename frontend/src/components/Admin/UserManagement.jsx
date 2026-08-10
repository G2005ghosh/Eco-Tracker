import React from 'react';

const UserManagement = ({ users, onRoleChange, currentUserId }) => {
  return (
    <table className="admin-table">
      <thead>
        <tr>
          <th>User ID</th>
          <th>Name</th>
          <th>Email</th>
          <th>Role</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        {users.map((u) => (
          <tr key={u.id}>
            <td>#{u.id}</td>
            <td>{u.name}</td>
            <td>{u.email}</td>
            <td><strong>{u.role?.toUpperCase()}</strong></td>
            <td>
              {u.id !== currentUserId ? (
                <button onClick={() => onRoleChange(u.id, u.role === 'admin' ? 'user' : 'admin')} style={{ cursor: 'pointer' }}>
                  Make {u.role === 'admin' ? 'User' : 'Admin'}
                </button>
              ) : (
                <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Current Session</span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default UserManagement;