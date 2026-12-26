const Seller = require("../../models/sellerModel.js");
const otpGenerator = require("otp-generator");
const cloudinary = require("../../services/cloudinary");
const Product = require("../../models/Product");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Inquiry = require("../../models/Inquiry");
const sgMail = require("@sendgrid/mail");
const Otp = require("../../models/Otp.model");

const fs = require("fs");
const path = require("path");

// SAFE INITIALIZATION
if (!process.env.SENDGRID_API_KEY) {
  require("dotenv").config({
    path: require("path").resolve(__dirname, "../../.env"),
  });
}

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

// ==========================================
// 1. SEND EMAIL OTP (Uses Separate Otp Model)
// ==========================================
exports.sendEmailOtp = async (req, res) => {
  try {
    let { businessEmail } = req.body;

    if (!businessEmail) {
      return res.status(400).json({ error: "Business email is required." });
    }

    businessEmail = String(businessEmail).trim().toLowerCase();

    // Sirf FULLY registered seller (jisme password set ho) ko block karo
    const existingSeller = await Seller.findOne({ businessEmail });
    if (existingSeller && existingSeller.password) {
      return res.status(400).json({
        error: "This email is already registered. Please login instead.",
      });
    }

    // Agar purana aadha-adhura record (bina password) pada hai toh usko saaf kar do
    if (existingSeller && !existingSeller.password) {
      await Seller.deleteOne({ _id: existingSeller._id });
    }

    // 6-digit numeric OTP
    const generatedOtp = otpGenerator.generate(6, {
      digits: true,
      upperCaseAlphabets: false,
      lowerCaseAlphabets: false,
      specialChars: false,
    });

    const expiryTime = new Date(Date.now() + 5 * 60 * 1000); // 5 mins expiry

    // Otp collection mein save/update karo (Seller collection ko touch nahi karega)
    await Otp.findOneAndUpdate(
      { email: businessEmail },
      {
        otp: generatedOtp,
        expiresAt: expiryTime,
        isVerified: false,
        createdAt: new Date(), // TTL timer reset
      },
      { upsert: true, new: true }
    );

    // SendGrid se OTP mail bhejo
    const msg = {
      to: businessEmail,
      from: {
        email: process.env.SENDER_EMAIL,
        name: "Transparent Trade Exchange",
      },
      subject: "Your Email Verification OTP - Transparent Trade Exchange",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; max-width: 520px; margin: auto;">
          <h2 style="color: #1f5f67; margin-top: 0;">Verify Your Business Email</h2>
          <p style="color: #334155; font-size: 14px;">Use the OTP below to verify your email and continue your exporter registration:</p>
          <div style="background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 16px; text-align: center; font-size: 30px; font-weight: bold; letter-spacing: 8px; color: #0f172a; margin: 20px 0;">
            ${generatedOtp}
          </div>
          <p style="color: #64748b; font-size: 12px;">This OTP is valid for 5 minutes. Do not share it with anyone.</p>
        </div>
      `,
    };

    await sgMail.send(msg);

    res.status(200).json({
      success: true,
      message: "OTP sent successfully to your email!",
    });
  } catch (error) {
    console.error("SendGrid OTP Error:", error.response?.body || error);
    res.status(500).json({
      error: "Failed to send OTP email. Please check your email and try again.",
    });
  }
};

// ==========================================
// 2. VERIFY EMAIL OTP
// ==========================================
exports.verifyEmailOtp = async (req, res) => {
  try {
    let { businessEmail, otp } = req.body;

    if (!businessEmail || !otp) {
      return res.status(400).json({ error: "Email and OTP are required." });
    }

    businessEmail = String(businessEmail).trim().toLowerCase();
    otp = String(otp).trim();

    const otpRecord = await Otp.findOne({ email: businessEmail });
    if (!otpRecord) {
      return res
        .status(404)
        .json({ error: "OTP expired or not found. Please request a new one." });
    }

    if (otpRecord.otp !== otp) {
      return res.status(400).json({ error: "Invalid OTP." });
    }

    if (otpRecord.expiresAt < new Date()) {
      return res
        .status(400)
        .json({ error: "OTP expired. Please request a new one." });
    }

    otpRecord.isVerified = true;
    otpRecord.otp = null;
    await otpRecord.save();

    res.status(200).json({
      success: true,
      message: "Email verified successfully!",
    });
  } catch (error) {
    console.error("Verify Email OTP Error:", error);
    res.status(500).json({ error: "Server error during email verification." });
  }
};

const uploadToCloudinary = async (file) => {
  try {
    const filePath = path.resolve(file.path);
    const result = await cloudinary.uploader.upload(filePath, {
      folder: "niryat_aarambh_sellers",
    });

    try {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch (err) {
      console.log("File already deleted or not found");
    }

    return result.secure_url;
  } catch (error) {
    console.error("Cloudinary Upload Error:", error);
    throw error;
  }
};

// ==========================================
// 3. COMPLETE REGISTRATION (After Email Verification + Checklist)
// ==========================================
exports.completeRegistration = async (req, res) => {
  try {
    let {
      businessPhone,
      businessEmail,
      password,
      exportChecklists,
      compatibilityScores,
      ...otherData
    } = req.body;

    // 1. Basic Validations
    if (!businessEmail) {
      return res.status(400).json({ error: "Business Email is required!" });
    }
    if (!businessPhone) {
      return res
        .status(400)
        .json({ error: "Business Phone is missing in request!" });
    }
    if (!password || password.length < 6) {
      return res
        .status(400)
        .json({ error: "Password must be at least 6 characters long!" });
    }

    businessEmail = String(businessEmail).trim().toLowerCase();
    businessPhone = String(businessPhone).trim();
    if (!businessPhone.startsWith("+")) {
      businessPhone = `+91${businessPhone}`;
    }

    // 2. Check if Email was verified via Otp collection
    const otpRecord = await Otp.findOne({
      email: businessEmail,
      isVerified: true,
    });
    if (!otpRecord) {
      return res.status(400).json({
        error: "Please verify your email with OTP before registering.",
      });
    }

    // 3. Check if Email or Phone already exists (sirf completed accounts check karo)
    const existingSeller = await Seller.findOne({
      $and: [
        { $or: [{ businessEmail }, { businessPhone }] },
        { password: { $exists: true, $nin: [null, ""] } },
      ],
    });
    if (existingSeller) {
      return res.status(400).json({
        error:
          "This email or phone number is already registered. Please login instead.",
      });
    }

    // Purane incomplete (bina password) records saaf kar do taaki duplicate key error na aaye
    await Seller.deleteMany({
      $and: [
        { $or: [{ businessEmail }, { businessPhone }] },
        {
          $or: [
            { password: { $exists: false } },
            { password: null },
            { password: "" },
          ],
        },
      ],
    });

    // 4. Hash Password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 5. Handle Image Uploads
    let profileImageUrl = null;
    let coverImageUrl = null;

    if (req.files?.profileImage) {
      profileImageUrl = await uploadToCloudinary(req.files.profileImage[0]);
    }
    if (req.files?.coverImage) {
      coverImageUrl = await uploadToCloudinary(req.files.coverImage[0]);
    }

    // 6. Safely Parse Checklist & Scores
    let parsedChecklists = {};
    let parsedScores = { australia: 0, usa: 0, europe: 0, asia: 0 };

    if (exportChecklists) {
      try {
        parsedChecklists = JSON.parse(exportChecklists);
      } catch (err) {
        console.error("Checklist JSON parse error:", err);
      }
    }
    if (compatibilityScores) {
      try {
        parsedScores = JSON.parse(compatibilityScores);
      } catch (err) {
        console.error("Scores JSON parse error:", err);
      }
    }

    // 7. Create New Complete Seller Record
    const newSeller = new Seller({
      businessEmail,
      businessPhone,
      password: hashedPassword,
      isEmailVerified: true,
      profileImage: profileImageUrl,
      coverImage: coverImageUrl,
      exportChecklists: parsedChecklists,
      compatibilityScores: parsedScores,
      ...otherData,
    });

    await newSeller.save();

    // 8. Delete verified OTP record after successful registration
    await Otp.deleteOne({ _id: otpRecord._id });

    // 9. Generate JWT Token
    const token = jwt.sign({ id: newSeller._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    newSeller.password = undefined;

    res.status(201).json({
      message: "Registration successful!",
      seller: newSeller,
      token,
    });
  } catch (error) {
    console.error("Registration Error:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
};

// ==========================================
// 4. SELLER LOGIN
// ==========================================
exports.login = async (req, res) => {
  try {
    let { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "Email/Phone and password are required." });
    }

    email = String(email).trim().toLowerCase();

    let phoneQuery = email;
    if (!phoneQuery.startsWith("+") && !isNaN(phoneQuery)) {
      phoneQuery = `+91${phoneQuery}`;
    }

    const seller = await Seller.findOne({
      $or: [{ businessEmail: email }, { businessPhone: phoneQuery }],
    });

    if (!seller || !seller.password) {
      return res.status(404).json({
        error: "Account not found. Please complete registration first.",
      });
    }

    const isMatch = await bcrypt.compare(password, seller.password);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    if (seller.isBlocked) {
      return res
        .status(403)
        .json({ error: "Your account has been blocked by Admin." });
    }

    const token = jwt.sign({ id: seller._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    seller.password = undefined;

    res.status(200).json({
      message: "Login successful!",
      seller,
      token,
    });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ error: "Server error during login." });
  }
};

// ==========================================
// 5. UPDATE SUBSCRIPTION PLAN
// ==========================================
exports.updatePlan = async (req, res) => {
  try {
    const { sellerId, planName } = req.body;

    const seller = await Seller.findByIdAndUpdate(
      sellerId,
      { currentPlan: planName },
      { new: true }
    );

    res.status(200).json({ message: `Plan updated to ${planName}`, seller });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ==========================================
// 6. ADD PRODUCT
// ==========================================
exports.addProduct = async (req, res) => {
  try {
    const {
      sellerId,
      productName,
      category,
      price,
      unit,
      moq,
      moqUnit,
      description,
      timelineData,
    } = req.body;

    if (!sellerId) {
      return res.status(400).json({ error: "Seller ID is required." });
    }

    const seller = await Seller.findById(sellerId);
    if (!seller) {
      return res.status(404).json({ error: "Seller not found in database." });
    }

    let parsedTimeline = [];
    if (timelineData) {
      try {
        const rawTimeline = JSON.parse(timelineData);
        parsedTimeline = rawTimeline.filter(
          (step) =>
            step.title?.trim() !== "" ||
            step.date?.trim() !== "" ||
            step.description?.trim() !== ""
        );
      } catch (err) {
        console.error("Error parsing timeline data:", err);
        return res.status(400).json({ error: "Invalid timeline data format." });
      }
    }

    let mainImageUrl = null;

    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        if (file.fieldname === "productImage") {
          mainImageUrl = await uploadToCloudinary(file);
        } else if (file.fieldname.startsWith("timelineImage_")) {
          const index = parseInt(file.fieldname.split("_")[1]);
          const timelinePicUrl = await uploadToCloudinary(file);

          if (parsedTimeline[index]) {
            parsedTimeline[index].timelineImage = timelinePicUrl;
          }
        }
      }
    }

    if (!mainImageUrl) {
      return res.status(400).json({ error: "Product main image is required." });
    }

    const newProduct = new Product({
      sellerId,
      companyName: seller.businessName,
      productName,
      category,
      price,
      unit,
      moq,
      moqUnit,
      description,
      productImage: mainImageUrl,
      productTimeline: parsedTimeline,
      verifiedExporter: "Verified",
      gstVerified: "Verified",
    });

    await newProduct.save();

    res.status(201).json({
      message: "Product added successfully!",
      product: newProduct,
    });
  } catch (error) {
    console.error("Add Product Error:", error);
    res.status(500).json({ error: error.message });
  }
};

// ==========================================
// 7. FETCH SELLER'S PRODUCTS
// ==========================================
exports.getMyProducts = async (req, res) => {
  try {
    const sellerId = req.user.id;

    const products = await Product.find({ sellerId }).sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      products,
    });
  } catch (error) {
    res.status(500).json({ error: "Server error." });
  }
};

// ==========================================
// 8. LOGOUT
// ==========================================
exports.logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
  res.status(200).json({ message: "Logged out successfully!" });
};

// ==========================================
// 9. GET SELLER INQUIRIES
// ==========================================
exports.getSellerInquiries = async (req, res) => {
  try {
    const sellerId = req.user.id;

    const inquiries = await Inquiry.find({ sellerId })
      .populate("productId", "productName productImage")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, inquiries });
  } catch (error) {
    console.error("Get Inquiries Error:", error);
    res.status(500).json({ error: "Failed to fetch inquiries." });
  }
};

// ==========================================
// 10. UPDATE INQUIRY STATUS
// ==========================================
exports.updateInquiryStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const updatedInquiry = await Inquiry.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    res.status(200).json({ success: true, inquiry: updatedInquiry });
  } catch (error) {
    res.status(500).json({ error: "Failed to update status." });
  }
};

// ==========================================
// 11. UPDATE PRODUCT
// ==========================================
exports.updateProduct = async (req, res) => {
  try {
    const productId = req.params.id;
    const {
      productName,
      category,
      price,
      unit,
      moq,
      moqUnit,
      description,
      timelineData,
    } = req.body;

    const existingProduct = await Product.findById(productId);
    if (!existingProduct) {
      return res.status(404).json({ error: "Product not found." });
    }

    let parsedTimeline = [];
    if (timelineData) {
      const rawTimeline = JSON.parse(timelineData);
      parsedTimeline = rawTimeline
        .filter(
          (step) =>
            step.title?.trim() !== "" ||
            step.date?.trim() !== "" ||
            step.description?.trim() !== ""
        )
        .map((step) => ({
          date: step.date || "N/A",
          title: step.title || "N/A",
          description: step.description || "N/A",
          timelineImage: step.existingImage || "",
        }));
    }

    let updatedMainImage = existingProduct.productImage;

    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        if (file.fieldname === "productImage") {
          updatedMainImage = await uploadToCloudinary(file);
        } else if (file.fieldname.startsWith("timelineImage_")) {
          const index = parseInt(file.fieldname.split("_")[1]);
          const newTimelinePicUrl = await uploadToCloudinary(file);

          if (parsedTimeline[index]) {
            parsedTimeline[index].timelineImage = newTimelinePicUrl;
          }
        }
      }
    }

    existingProduct.productName = productName;
    existingProduct.category = category;
    existingProduct.price = price;
    existingProduct.unit = unit;
    existingProduct.moq = moq;
    existingProduct.moqUnit = moqUnit;
    existingProduct.description = description;
    existingProduct.productImage = updatedMainImage;
    existingProduct.productTimeline = parsedTimeline;

    await existingProduct.save();

    res.status(200).json({
      message: "Product updated successfully!",
      product: existingProduct,
    });
  } catch (error) {
    console.error("Update Product Error:", error);
    res.status(500).json({ error: "Failed to update product." });
  }
};