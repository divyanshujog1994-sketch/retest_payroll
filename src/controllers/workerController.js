const Worker = require('../models/Worker');

/**
 * Create a new worker
 */
exports.createWorker = async (req, res) => {
  try {
    const { name, phoneNumber, whatsappNumber, designation, employerId, bankDetails } = req.body;

    // Validate required fields
    if (!name || !phoneNumber || !whatsappNumber || !employerId) {
      return res.status(400).json({
        success: false,
        message: 'Name, phone number, WhatsApp number, and employer ID are required',
      });
    }

    const worker = new Worker({
      name,
      phoneNumber,
      whatsappNumber,
      designation,
      employerId,
      bankDetails,
    });

    await worker.save();

    res.status(201).json({
      success: true,
      message: 'Worker created successfully',
      data: worker,
    });
  } catch (error) {
    console.error('Error creating worker:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating worker',
      error: error.message,
    });
  }
};

/**
 * Get all workers for an employer
 */
exports.getWorkers = async (req, res) => {
  try {
    const { employerId } = req.query;

    if (!employerId) {
      return res.status(400).json({
        success: false,
        message: 'Employer ID is required',
      });
    }

    const workers = await Worker.find({ employerId, isActive: true }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: workers.length,
      data: workers,
    });
  } catch (error) {
    console.error('Error fetching workers:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching workers',
      error: error.message,
    });
  }
};

/**
 * Get a single worker by ID
 */
exports.getWorkerById = async (req, res) => {
  try {
    const { id } = req.params;

    const worker = await Worker.findById(id);

    if (!worker) {
      return res.status(404).json({
        success: false,
        message: 'Worker not found',
      });
    }

    res.status(200).json({
      success: true,
      data: worker,
    });
  } catch (error) {
    console.error('Error fetching worker:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching worker',
      error: error.message,
    });
  }
};

/**
 * Update a worker
 */
exports.updateWorker = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const worker = await Worker.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!worker) {
      return res.status(404).json({
        success: false,
        message: 'Worker not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Worker updated successfully',
      data: worker,
    });
  } catch (error) {
    console.error('Error updating worker:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating worker',
      error: error.message,
    });
  }
};

/**
 * Delete a worker (soft delete)
 */
exports.deleteWorker = async (req, res) => {
  try {
    const { id } = req.params;

    const worker = await Worker.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    );

    if (!worker) {
      return res.status(404).json({
        success: false,
        message: 'Worker not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Worker deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting worker:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting worker',
      error: error.message,
    });
  }
};
