const express = require("express");
const router = express.Router();
const sellerController = require("../../controller/sellerController/sellerController");
const upload = require("../../middlewares/multer");
const verifySellerToken = require("../../middlewares/authMiddlware");

// Email OTP Routes (SendGrid)
router.post("/send-email-otp", sellerController.sendEmailOtp);
router.post("/verify-email-otp", sellerController.verifyEmailOtp);

// Registration Route
router.post(
  "/register",
  upload.fields([
    { name: "profileImage", maxCount: 1 },
    { name: "coverImage", maxCount: 1 },
  ]),
  sellerController.completeRegistration
);

router.post("/login", sellerController.login);
router.post("/logout", sellerController.logout);

// Subscription & Products Routes
router.put("/update-plan", sellerController.updatePlan);
router.post("/add-product", upload.any(), sellerController.addProduct);
router.get("/my-products", verifySellerToken, sellerController.getMyProducts);
router.put("/update-product/:id", upload.any(), sellerController.updateProduct);
router.get("/my-inquiries", verifySellerToken, sellerController.getSellerInquiries);
router.put("/update-status/:id", verifySellerToken, sellerController.updateInquiryStatus);

module.exports = router;