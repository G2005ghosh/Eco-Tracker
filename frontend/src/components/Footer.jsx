import React from 'react';

const Footer = () => {
  return (
    <footer className="footer">
      <p>© {new Date().getFullYear()} Local Eco-Tracker — Crowdsourced Neighborhood Environmental Action</p>
    </footer>
  );
};

export default Footer;