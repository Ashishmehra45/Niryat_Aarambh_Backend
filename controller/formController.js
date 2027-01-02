const Registration = require("../models/Registration");
const QuickEnquiry = require("../models/QuickEnquiry");
const Contact = require("../models/Contact");

// ================= REGISTRATIONS =================
exports.createRegistration = async (req, res) => {
  try {
    const {
      fullName,
      email,
      mobile,
      city,
      selectedPackage,
      experience,
      background,
      message,
    } = req.body;

    if (!fullName || !email || !mobile || !selectedPackage) {
      return res.status(400).json({ message: "Required fields are missing." });
    }

    const registration = await Registration.create({
      fullName,
      email,
      mobile,
      city,
      selectedPackage,
      experience,
      background,
      message,
    });

    res.status(201).json({
      success: true,
      message: "Registration submitted successfully",
      data: registration,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getRegistrations = async (req, res) => {
  try {
    const list = await Registration.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: list.length, data: list });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateRegistrationStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const updated = await Registration.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: "Record not found" });
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteRegistration = async (req, res) => {
  try {
    await Registration.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: "Registration deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ================= QUICK ENQUIRIES =================
exports.createQuickEnquiry = async (req, res) => {
  try {
    const { fullName, mobile } = req.body;
    if (!fullName || !mobile) {
      return res.status(400).json({ message: "Name and mobile are required." });
    }

    const enquiry = await QuickEnquiry.create({ fullName, mobile });
    res.status(201).json({
      success: true,
      message: "Quick enquiry saved",
      data: enquiry,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getQuickEnquiries = async (req, res) => {
  try {
    const list = await QuickEnquiry.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: list.length, data: list });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateQuickEnquiryStatus = async (req, res) => {
  try {
    const updated = await QuickEnquiry.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteQuickEnquiry = async (req, res) => {
  try {
    await QuickEnquiry.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: "Enquiry deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ================= CONTACT MESSAGES =================
exports.createContact = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: "All fields are required." });
    }

    const contact = await Contact.create({ name, email, subject, message });
    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: contact,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getContacts = async (req, res) => {
  try {
    const list = await Contact.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: list.length, data: list });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateContactStatus = async (req, res) => {
  try {
    const updated = await Contact.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteContact = async (req, res) => {
  try {
    await Contact.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: "Contact deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};