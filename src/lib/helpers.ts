export const naira = (n: number | null | undefined) =>
  "₦" + Number(n || 0).toLocaleString("en-NG");

export const isValidNigerianPhone = (p: string) => {
  const d = p.replace(/[\s-]/g, "");
  return /^(\+234|234|0)[789][01]\d{8}$/.test(d);
};
export const normalizePhone = (p: string) => {
  const d = p.replace(/[\s-]/g, "");
  if (d.startsWith("0")) return "+234" + d.slice(1);
  return d;
};
export const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export const passwordStrength = (p: string) => {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p)) s++;
  if (/[0-9]/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s; // 0-4
};
export const cleanUser = (u: any) => u && ({
  id: u.id, name: u.name, company: u.company || "", serviceType: u.serviceType || "",
  email: u.email, phone: u.phone, role: u.role, status: u.status,
  createdAt: u.createdAt,
});
export const FALLBACK_IMAGES = {
  accommodation: [
    "https://images.pexels.com/photos/19916715/pexels-photo-19916715.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    "https://images.pexels.com/photos/6980671/pexels-photo-6980671.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    "https://images.pexels.com/photos/3999070/pexels-photo-3999070.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    "https://images.pexels.com/photos/34557960/pexels-photo-34557960.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
  ],
  property: [
    "https://images.pexels.com/photos/30580640/pexels-photo-30580640.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    "https://images.pexels.com/photos/37692742/pexels-photo-37692742.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    "https://images.pexels.com/photos/19344325/pexels-photo-19344325.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    "https://images.pexels.com/photos/30211366/pexels-photo-30211366.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
  ],
  product: [
    "https://images.pexels.com/photos/30536511/pexels-photo-30536511.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    "https://images.pexels.com/photos/5486155/pexels-photo-5486155.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    "https://images.pexels.com/photos/17911948/pexels-photo-17911948.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    "https://images.pexels.com/photos/13722888/pexels-photo-13722888.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
  ],
};
