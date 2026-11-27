// Optional: Agar aap orders ko free Firebase Firestore mein save karna chahein
// toh apni Firebase project config yahan paste karein.
// Bina Firebase ke bhi site 100% kaam karti hai (WhatsApp COD Checkout ke saath).

export const FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

export const STORE_SETTINGS = {
  brandName: "Faisalabad Fabrics",
  whatsappNumber: "923001234567", // Apna WhatsApp number 923xx format mein likhein
  codFeePkr: 200,
  freeDeliveryThresholdPkr: 5000,
  webhookUrl: "" // Optional: whatsapp-bot server URL ya Google Apps Script URL
};
