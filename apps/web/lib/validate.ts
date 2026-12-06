export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export const isIndianMobile = (v: string) => /^[6-9]\d{9}$/.test(v);
