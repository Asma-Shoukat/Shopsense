import { AuthProvider } from "@/context/AuthContext";
import "@/styles/globals.css";
export const metadata = {
  title: "ShopSense - AI Purchase Intention Predictor",
  description:
    "ShopSense predicts whether an online shopping visitor will make a purchase from their browsing behaviour.",
};
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
