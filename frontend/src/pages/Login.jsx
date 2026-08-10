import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import "../App.css"; // Make sure this points to wherever your CSS is saved!

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [greeting, setGreeting] = useState('');
    
    const navigate = useNavigate();
    const { login } = useAuth();

    // Dynamic time-based greeting
    useEffect(() => {
        const hour = new Date().getHours();
        if (hour < 12) setGreeting('Good Morning');
        else if (hour < 18) setGreeting('Good Afternoon');
        else setGreeting('Good Evening');
    }, []);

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
            setError(err.message || 'Authentication failed. Verify credentials.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-gov-page">
            <div className="auth-gov-card">
                
                {/* Left Brand Panel */}
                <div 
                    className="auth-gov-panel auth-gov-brand" 
                    style={{ backgroundImage: "url('https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=80')" }}
                >
                    <div className="auth-gov-brand-content">
                        <h2>🏛️ CivicEnviro System</h2>
                        <p>Secure Municipal Access Portal.</p>
                        <div className="auth-gov-checklist">
                            <div>✓ Protected by Dept. of Environmental Protection</div>
                            <div>✓ 256-bit Encrypted Connection</div>
                            <div>✓ Monitored Access</div>
                        </div>
                    </div>
                </div>

                {/* Right Form Panel */}
                <div className="auth-gov-panel auth-gov-form">
                    <h1>System Login</h1>
                    <span className="auth-gov-greeting">{greeting}, Citizen.</span>

                    {error && <div className="auth-gov-error">{error}</div>}

                    <form onSubmit={handleLogin}>
                        <div>
                            <label>Registered Email Address</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="name@example.com"
                                required
                            />
                        </div>

                        <div>
                            <label>Secure Password</label>
                            <div className="password-input-wrapper">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter authorization key"
                                    required
                                />
                                <button
                                    type="button"
                                    className="password-toggle-btn"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? '🙈' : '👁️'}
                                </button>
                            </div>
                        </div>

                        <button type="submit" className="btn-gov-submit" disabled={loading}>
                            {loading ? 'Authenticating...' : 'Authorize Access'}
                        </button>
                    </form>

                    <div className="auth-gov-footer">
                        Require portal access? <Link to="/register">Register Profile</Link>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default Login;