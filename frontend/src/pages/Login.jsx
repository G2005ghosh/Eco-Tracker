import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const { login } = useAuth();

    // Municipal-style backgrounds
    const backgrounds = [
        'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=80',
    ];

    const [currentBgIndex, setCurrentBgIndex] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentBgIndex((prevIndex) => (prevIndex + 1) % backgrounds.length);
        }, 5000);
        return () => clearInterval(interval);
    }, [backgrounds.length]);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const user = await login(email, password);
            const role = (user?.role || '').toLowerCase();
            if (role.includes('admin')) {
                navigate('/admin');
            } else {
                navigate('/home');
            }
        } catch (err) {
            setError(err.message || 'Invalid credentials provided.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-gov-page">
            <div className="auth-gov-card">
                {/* LEFT BRANDING PANEL */}
                <div 
                    className="auth-gov-panel auth-gov-brand"
                    style={{ backgroundImage: `url(${backgrounds[currentBgIndex]})` }}
                >
                    <div className="auth-gov-brand-content">
                        <div style={{ fontSize: '36px', marginBottom: '16px' }}>🏛️</div>
                        <h2>Resident Portal</h2>
                        <p>Authenticate your profile to access municipal reporting tools and track environmental public records.</p>
                        
                        <div className="auth-gov-checklist">
                            <div><span>✔️</span> File official environmental reports</div>
                            <div><span>✔️</span> Access public records and statuses</div>
                            <div><span>✔️</span> Communicate with municipal workers</div>
                        </div>
                    </div>
                </div>

                {/* RIGHT FORM PANEL */}
                <div className="auth-gov-panel auth-gov-form">
                    <h1>Secure Login</h1>
                    <p className="auth-gov-form-subtitle">Department of Environmental Protection</p>

                    {error && <div className="auth-gov-error">{error}</div>}

                    <form onSubmit={handleLogin}>
                        <div>
                            <label>Email Address</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="name@example.com"
                                required
                            />
                        </div>

                        <div>
                            <label>Password</label>
                            <div className="password-input-wrapper">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter secure password"
                                    required
                                />
                                <button
                                    type="button"
                                    className="password-toggle-btn"
                                    onClick={() => setShowPassword(!showPassword)}
                                    title={showPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showPassword ? '🙈' : '👁️'}
                                </button>
                            </div>
                        </div>

                        <button type="submit" className="btn-gov-submit" disabled={loading}>
                            {loading ? 'Authenticating...' : 'Sign In'}
                        </button>
                    </form>

                    <div className="auth-gov-footer">
                        Don't have a resident account?{' '}
                        <Link to="/register">Register Here</Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;