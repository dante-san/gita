import React from "react";

const Footer = () => {
  return (
    <footer className="text-center py-1 border-t-2 border-amber-600 flex-shrink-0 mt-2">
      <div className="flex justify-center items-center gap-1">
        <span className="rudraksha-pattern"></span>
        <span className="text-base text-amber-700">🕉️</span>
        <span className="rudraksha-pattern"></span>
      </div>
      <p className="font-crimson text-xs text-amber-900">ॐ शान्तिः शान्तिः शान्तिः</p>
      <p className="font-crimson text-sm text-amber-800">
        © {new Date().getFullYear()} Bhagavad Gita Portal • May the divine wisdom light your path
      </p>
    </footer>
  );
};

export default Footer;
