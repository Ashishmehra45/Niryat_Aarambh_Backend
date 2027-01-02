const express = require("express");
const router = express.Router();
const {
  createRegistration,
  getRegistrations,
  updateRegistrationStatus,
  deleteRegistration,
  createQuickEnquiry,
  getQuickEnquiries,
  updateQuickEnquiryStatus,
  deleteQuickEnquiry,
  createContact,
  getContacts,
  updateContactStatus,
  deleteContact,
} = require("../controller/formController");

// Registrations
router.post("/registrations", createRegistration);
router.get("/registrations", getRegistrations);
router.patch("/registrations/:id", updateRegistrationStatus);
router.delete("/registrations/:id", deleteRegistration);

// Quick Enquiries
router.post("/quick-enquiries", createQuickEnquiry);
router.get("/quick-enquiries", getQuickEnquiries);
router.patch("/quick-enquiries/:id", updateQuickEnquiryStatus);
router.delete("/quick-enquiries/:id", deleteQuickEnquiry);

// Contacts
router.post("/contacts", createContact);
router.get("/contacts", getContacts);
router.patch("/contacts/:id", updateContactStatus);
router.delete("/contacts/:id", deleteContact);

module.exports = router;