// ULTRA-DYNAMIC Pet Controller - Handles any data format
const Pet = require('../models/Pet');
const User = require('../models/User');
const mongoose = require('mongoose');

// Utility function to safely parse any data format
const parseFlexibleData = (data, fieldName = 'data') => {
  if (!data) return null;

  console.log(`Parsing ${fieldName}:`, typeof data, data);

  // If already an object/array, return it
  if (typeof data === 'object' && data !== null) {
    return data;
  }

  // If it's a string, try multiple parsing approaches
  if (typeof data === 'string') {
    const trimmed = data.trim();
    
    // Handle empty strings
    if (!trimmed || trimmed === 'null' || trimmed === 'undefined') {
      return null;
    }

    // Try JSON.parse first
    try {
      const parsed = JSON.parse(trimmed);
      console.log(`Successfully parsed ${fieldName} with JSON.parse:`, parsed);
      return parsed;
    } catch (jsonError) {
      console.log(`JSON parse failed for ${fieldName}, trying alternative methods`);
    }

    // Try to handle malformed JSON strings
    try {
      // Clean up common formatting issues
      let cleanString = trimmed
        .replace(/^["']|["']$/g, '') // Remove surrounding quotes
        .replace(/\\n/g, '\n')      // Fix escaped newlines
        .replace(/\\"/g, '"')       // Fix escaped quotes
        .replace(/\\'/g, "'")       // Fix escaped single quotes
        .replace(/\s+/g, ' ')       // Normalize whitespace
        .trim();

      // If it looks like an array or object, try to parse again
      if ((cleanString.startsWith('[') && cleanString.endsWith(']')) || 
          (cleanString.startsWith('{') && cleanString.endsWith('}'))) {
        const reparsed = JSON.parse(cleanString);
        console.log(`Successfully cleaned and parsed ${fieldName}:`, reparsed);
        return reparsed;
      }

      // If it's a simple string value, return it
      return cleanString;
    } catch (cleanError) {
      console.log(`All parsing failed for ${fieldName}, returning as string:`, trimmed);
      return trimmed;
    }
  }

  // For any other type, convert to string and return
  return String(data);
};

// Utility to normalize allergies data from any format
const normalizeAllergies = (allergiesData) => {
  if (!allergiesData) return [];

  console.log('Processing allergies:', typeof allergiesData, allergiesData);

  try {
    const parsed = parseFlexibleData(allergiesData, 'allergies');
    
    if (!parsed) return [];

    let allergiesArray = Array.isArray(parsed) ? parsed : [parsed];

    return allergiesArray.map(allergy => {
      // Handle string allergen
      if (typeof allergy === 'string') {
        return {
          type: allergy.trim(),
          severity: 'mild',
          symptoms: [],
          notes: ''
        };
      }

      // Handle object allergen
      if (typeof allergy === 'object' && allergy !== null) {
        return {
          type: String(allergy.type || allergy.name || allergy.allergy || 'Unknown Allergy').trim(),
          severity: String(allergy.severity || 'mild'),
          symptoms: Array.isArray(allergy.symptoms) ? allergy.symptoms : [],
          notes: [
            allergy.notes,
            allergy.drug_administered ? `Medication: ${allergy.drug_administered}` : '',
            allergy.prescription ? `Prescription: ${allergy.prescription}` : ''
          ].filter(Boolean).join('. ')
        };
      }

      return {
        type: 'Unknown Allergy',
        severity: 'mild',
        symptoms: [],
        notes: ''
      };
    }).filter(allergy => allergy.type && allergy.type !== 'Unknown Allergy');

  } catch (error) {
    console.error('Error normalizing allergies:', error);
    return [];
  }
};

// Utility to normalize health issues from any format
const normalizeHealthIssues = (healthData) => {
  if (!healthData) return [];

  try {
    const parsed = parseFlexibleData(healthData, 'health_issues');
    
    if (!parsed) return [];

    let healthArray = Array.isArray(parsed) ? parsed : [parsed];

    return healthArray.map(issue => {
      if (typeof issue === 'string') {
        return {
          condition: issue.trim(),
          treatmentStatus: 'active',
          notes: ''
        };
      }

      if (typeof issue === 'object' && issue !== null) {
        return {
          condition: String(issue.condition || issue.name || issue.issue || 'Unknown Condition').trim(),
          diagnosedDate: issue.diagnosedDate ? new Date(issue.diagnosedDate) : undefined,
          treatmentStatus: String(issue.treatmentStatus || issue.status || 'active'),
          notes: String(issue.notes || issue.description || '').trim()
        };
      }

      return null;
    }).filter(Boolean);

  } catch (error) {
    console.error('Error normalizing health issues:', error);
    return [];
  }
};

// MAIN DYNAMIC SAVE PET FUNCTION
exports.savePet = async (req, res) => {
  try {
    const userId = req.user.id;
    let requestData = req.body;

    console.log('=== RAW REQUEST DATA ===');
    console.log(JSON.stringify(requestData, null, 2));

    // Basic pet data with safe extraction
    const petData = {
      owner: userId,
      name: String(requestData.name || requestData.petName || 'Unnamed Pet').trim(),
      type: String(requestData.type || requestData.petType || 'unknown').toLowerCase().trim(),
      gender: String(requestData.gender || 'unknown').toLowerCase(),
      status: 'active',
      isCompleted: true
    };

    // Validate minimum requirements
    if (!petData.name || petData.name === 'Unnamed Pet') {
      return res.status(400).json({ message: 'Pet name is required.' });
    }

    if (!petData.type || petData.type === 'unknown') {
      return res.status(400).json({ message: 'Pet type is required.' });
    }

    // Handle optional fields dynamically
    const optionalFields = ['breed', 'notes', 'description'];
    optionalFields.forEach(field => {
      if (requestData[field]) {
        if (field === 'description' && !petData.notes) {
          petData.notes = String(requestData[field]).trim();
        } else if (field !== 'description') {
          petData[field] = String(requestData[field]).trim();
        }
      }
    });

    // Handle age - support any format
    if (requestData.age) {
      try {
        const ageData = parseFlexibleData(requestData.age, 'age');
        
        if (typeof ageData === 'object' && ageData !== null) {
          petData.age = {
            years: Math.max(0, parseInt(ageData.years) || 0),
            months: Math.max(0, parseInt(ageData.months) || 0)
          };
        } else if (typeof ageData === 'string') {
          // Parse age strings like "2 years", "6 months", "1-2 years", etc.
          const ageStr = ageData.toLowerCase();
          let years = 0, months = 0;

          // Handle ranges like "1-2 years"
          const rangeMatch = ageStr.match(/(\d+)-(\d+)\s*(year|month)/);
          if (rangeMatch) {
            const [, min, max, unit] = rangeMatch;
            const avg = Math.floor((parseInt(min) + parseInt(max)) / 2);
            if (unit.includes('year')) years = avg;
            else months = avg;
          } else {
            // Handle simple formats
            const yearMatch = ageStr.match(/(\d+)\s*year/);
            const monthMatch = ageStr.match(/(\d+)\s*month/);
            
            if (yearMatch) years = parseInt(yearMatch[1]) || 0;
            if (monthMatch) months = parseInt(monthMatch[1]) || 0;
          }

          petData.age = { years: Math.max(0, years), months: Math.max(0, months) };
        } else if (!isNaN(ageData)) {
          petData.age = { years: Math.max(0, parseInt(ageData)), months: 0 };
        }
      } catch (e) {
        console.warn('Error parsing age:', e);
      }
    }

    // Handle size - support any format
    if (requestData.size) {
      try {
        const sizeData = parseFlexibleData(requestData.size, 'size');
        let petSize = 'medium';

        if (typeof sizeData === 'string') {
          const sizeStr = sizeData.toLowerCase();
          
          const sizeMap = {
            'extra_small': 'extra_small', 'extra small': 'extra_small',
            'small': 'small', 'medium': 'medium', 'large': 'large',
            'extra_large': 'extra_large', 'extra large': 'extra_large'
          };
          
          petSize = sizeMap[sizeStr] || 'medium';

          // Handle weight ranges like "5-10 kg"
          const weightMatch = sizeStr.match(/(\d+)-(\d+)\s*kg/);
          if (weightMatch) {
            const avgWeight = (parseInt(weightMatch[1]) + parseInt(weightMatch[2])) / 2;
            if (avgWeight < 5) petSize = 'extra_small';
            else if (avgWeight < 15) petSize = 'small';
            else if (avgWeight < 30) petSize = 'medium';
            else if (avgWeight < 50) petSize = 'large';
            else petSize = 'extra_large';
          }
        }

        petData.size = petSize;
      } catch (e) {
        console.warn('Error parsing size:', e);
        petData.size = 'medium';
      }
    }

    // Handle color
    if (requestData.color) {
      try {
        const colorData = parseFlexibleData(requestData.color, 'color');
        
        if (typeof colorData === 'string') {
          petData.color = { primary: colorData.trim() };
        } else if (typeof colorData === 'object' && colorData !== null) {
          petData.color = {
            primary: String(colorData.primary || '').trim(),
            secondary: String(colorData.secondary || '').trim(),
            pattern: colorData.pattern || 'solid'
          };
        }
      } catch (e) {
        console.warn('Error parsing color:', e);
      }
    }

    // Handle date of birth
    if (requestData.dateOfBirth) {
      try {
        const date = new Date(requestData.dateOfBirth);
        if (!isNaN(date.getTime())) {
          petData.dateOfBirth = date;
        }
      } catch (e) {
        console.warn('Error parsing date of birth:', e);
      }
    }

    // Handle weight
    if (requestData.weight && !isNaN(requestData.weight)) {
      petData.weight = {
        value: parseFloat(requestData.weight),
        lastUpdated: new Date()
      };
    }

    // Create the pet with basic data
    const pet = new Pet(petData);

    // Handle image
    if (requestData.image_url) {
      try {
        new URL(requestData.image_url); // Validate URL
        pet.addImage(requestData.image_url, true);
      } catch (e) {
        console.warn('Invalid image URL:', requestData.image_url);
      }
    }

    // Initialize health info
    pet.healthInfo = pet.healthInfo || {};

    // Handle allergies with ultra-flexible parsing
    if (requestData.allergies || (requestData.has_allergies && requestData.allergies !== undefined)) {
      const normalizedAllergies = normalizeAllergies(requestData.allergies);
      if (normalizedAllergies.length > 0) {
        pet.healthInfo.allergies = normalizedAllergies;
        console.log('Final processed allergies:', normalizedAllergies);
      }
    }

    // Handle health issues
    if (requestData.health_issues || (requestData.has_health_issues && requestData.health_issues !== undefined)) {
      const normalizedHealthIssues = normalizeHealthIssues(requestData.health_issues);
      if (normalizedHealthIssues.length > 0) {
        pet.healthInfo.medicalConditions = normalizedHealthIssues;
        console.log('Final processed health issues:', normalizedHealthIssues);
      }
    }

    // Handle any additional dynamic fields
    const dynamicFields = Object.keys(requestData).filter(key => 
      !['name', 'petName', 'type', 'petType', 'gender', 'breed', 'age', 'size', 'color', 
        'dateOfBirth', 'weight', 'image_url', 'allergies', 'health_issues', 'notes', 
        'description', 'has_allergies', 'has_health_issues'].includes(key)
    );

    dynamicFields.forEach(field => {
      try {
        const value = parseFlexibleData(requestData[field], field);
        if (value !== null && value !== undefined) {
          // Store dynamic fields in notes or a custom field
          if (!pet.notes) pet.notes = '';
          pet.notes += `\n${field}: ${JSON.stringify(value)}`;
        }
      } catch (e) {
        console.warn(`Error handling dynamic field ${field}:`, e);
      }
    });

    // Save the pet
    await pet.save();
    await pet.populate('owner', 'name email');

    console.log(`✅ Pet saved successfully: ${pet.name} (${pet.type}) for user ${userId}`);

    // Success response
    res.status(201).json({
      success: true,
      message: 'Pet saved successfully!',
      pet: {
        id: pet._id,
        name: pet.name,
        type: pet.type,
        breed: pet.breed,
        gender: pet.gender,
        age: pet.ageDisplay,
        size: pet.size,
        mainImage: pet.mainImage,
        isCompleted: pet.isCompleted,
        owner: pet.owner,
        allergies: pet.healthInfo?.allergies || [],
        healthIssues: pet.healthInfo?.medicalConditions || []
      }
    });

  } catch (error) {
    console.error('❌ Save pet error:', error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ 
        success: false,
        message: 'Validation failed: ' + errors.join('. '),
        details: errors
      });
    }
    
    // Handle cast errors (like the allergy parsing issue)
    if (error.name === 'CastError') {
      console.error('Cast error details:', error);
      return res.status(400).json({ 
        success: false,
        message: `Data format error in field "${error.path}". Please check the data format and try again.`,
        error: 'CAST_ERROR',
        field: error.path
      });
    }
    
    // Handle duplicate key errors
    if (error.code === 11000) {
      return res.status(400).json({ 
        success: false,
        message: 'A pet with this information already exists.' 
      });
    }
    
    // Generic server error
    res.status(500).json({ 
      success: false,
      message: 'Server error while saving pet. Please try again.',
      error: 'SERVER_ERROR'
    });
  }
};

// Export other controller functions (keeping them the same)
exports.startPetOnboarding = async (req, res) => {
  try {
    const { petType } = req.body;
    const userId = req.user.id;

    if (!petType) {
      return res.status(400).json({ message: 'Pet type is required.' });
    }

    const pet = new Pet({
      owner: userId,
      type: petType.toLowerCase(),
      status: 'active'
    });

    await pet.save();

    res.status(201).json({
      success: true,
      message: 'Pet onboarding started successfully.',
      pet: {
        id: pet._id,
        type: pet.type,
        owner: pet.owner,
        completionProgress: pet.completionProgress,
        completionPercentage: pet.completionPercentage
      }
    });

  } catch (error) {
    console.error('Start pet onboarding error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ 
        success: false, 
        message: errors.join('. ') 
      });
    }
    
    res.status(500).json({ 
      success: false, 
      message: 'Server error while starting pet onboarding.' 
    });
  }
};

exports.getUserPets = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status = 'active', limit = 20, page = 1 } = req.query;

    const options = {
      status: status,
      limit: parseInt(limit),
      sort: { createdAt: -1 }
    };

    const pets = await Pet.findByOwner(userId, options)
      .populate('owner', 'name email avatar');

    const totalCount = await Pet.countDocuments({ 
      owner: userId, 
      status: status 
    });

    const formattedPets = pets.map(pet => ({
      id: pet._id,
      name: pet.name,
      type: pet.type,
      breed: pet.breed,
      gender: pet.gender,
      age: pet.ageDisplay,
      size: pet.size,
      mainImage: pet.mainImage,
      isCompleted: pet.isCompleted,
      completionPercentage: pet.completionPercentage,
      status: pet.status,
      createdAt: pet.createdAt,
      hasHealthIssues: pet.healthInfo?.medicalConditions?.length > 0,
      hasAllergies: pet.healthInfo?.allergies?.length > 0,
      nextVaccination: pet.nextVaccinationDue,
      upcomingTasks: pet.getUpcomingTasks().length
    }));

    res.status(200).json({
      success: true,
      pets: formattedPets,
      pagination: {
        total: totalCount,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(totalCount / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get user pets error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error while fetching pets.' 
    });
  }
};

exports.getPetById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid pet ID.' 
      });
    }

    const pet = await Pet.findOne({ _id: id, owner: userId })
      .populate('owner', 'name email avatar phone');

    if (!pet) {
      return res.status(404).json({ 
        success: false, 
        message: 'Pet not found.' 
      });
    }

    const petData = {
      id: pet._id,
      name: pet.name,
      type: pet.type,
      breed: pet.breed,
      gender: pet.gender,
      age: pet.ageDisplay,
      ageObject: pet.age,
      size: pet.size,
      weight: pet.weight,
      color: pet.color,
      dateOfBirth: pet.dateOfBirth,
      images: pet.images,
      mainImage: pet.mainImage,
      
      healthInfo: {
        isNeutered: pet.healthInfo?.isNeutered,
        neuteredDate: pet.healthInfo?.neuteredDate,
        vaccinations: pet.healthInfo?.vaccinations || [],
        medications: pet.healthInfo?.medications || [],
        allergies: pet.healthInfo?.allergies || [],
        medicalConditions: pet.healthInfo?.medicalConditions || [],
        lastVetVisit: pet.healthInfo?.lastVetVisit,
        emergencyContact: pet.healthInfo?.emergencyContact
      },
      
      behavior: {
        temperament: pet.behavior?.temperament || [],
        goodWith: pet.behavior?.goodWith || {},
        trainingLevel: pet.behavior?.trainingLevel,
        behavioralIssues: pet.behavior?.behavioralIssues || [],
        specialNeeds: pet.behavior?.specialNeeds || []
      },
      
      careInfo: {
        feedingSchedule: pet.careInfo?.feedingSchedule || [],
        exerciseNeeds: pet.careInfo?.exerciseNeeds,
        groomingNeeds: pet.careInfo?.groomingNeeds || {},
        specialInstructions: pet.careInfo?.specialInstructions
      },
      
      status: pet.status,
      isCompleted: pet.isCompleted,
      completionProgress: pet.completionProgress,
      completionPercentage: pet.completionPercentage,
      
      notes: pet.notes,
      identification: pet.identification,
      insurance: pet.insurance,
      
      recentActivity: pet.activityLog.slice(-5),
      upcomingTasks: pet.getUpcomingTasks(),
      nextVaccinationDue: pet.nextVaccinationDue,
      
      createdAt: pet.createdAt,
      updatedAt: pet.updatedAt,
      owner: pet.owner
    };

    res.status(200).json({ 
      success: true, 
      pet: petData 
    });

  } catch (error) {
    console.error('Get pet by ID error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error while fetching pet.' 
    });
  }
};

exports.updatePet = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const updateData = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid pet ID.' 
      });
    }

    const pet = await Pet.findOne({ _id: id, owner: userId });
    if (!pet) {
      return res.status(404).json({ 
        success: false, 
        message: 'Pet not found.' 
      });
    }

    const allowedUpdates = [
      'name', 'breed', 'gender', 'size', 'notes', 'dateOfBirth',
      'color', 'weight', 'healthInfo', 'behavior', 'careInfo',
      'identification', 'insurance'
    ];

    allowedUpdates.forEach(field => {
      if (updateData[field] !== undefined) {
        if (field === 'weight' && updateData[field]) {
          pet.updateWeight(parseFloat(updateData[field]));
        } else {
          pet[field] = updateData[field];
        }
      }
    });

    if (updateData.image_url && typeof updateData.image_url === 'string') {
      try {
        new URL(updateData.image_url);
        pet.addImage(updateData.image_url, true);
      } catch (e) {
        return res.status(400).json({ 
          success: false,
          message: 'Invalid image URL provided' 
        });
      }
    }

    if (updateData.age) {
      if (typeof updateData.age === 'object') {
        pet.age = {
          years: Math.max(0, parseInt(updateData.age.years) || 0),
          months: Math.max(0, parseInt(updateData.age.months) || 0)
        };
      }
    }

    await pet.save();

    res.status(200).json({
      success: true,
      message: 'Pet information updated successfully.',
      pet: {
        id: pet._id,
        name: pet.name,
        completionPercentage: pet.completionPercentage
      }
    });

  } catch (error) {
    console.error('Update pet error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ 
        success: false, 
        message: errors.join('. ') 
      });
    }
    
    res.status(500).json({ 
      success: false, 
      message: 'Server error while updating pet.' 
    });
  }
};
// Add missing functions that are referenced in routes but not defined
exports.updatePetField = async (req, res) => {
  try {
    const { id } = req.params;
    const { field, value } = req.body;
    const userId = req.user.id;

    if (!field || value === undefined) {
      return res.status(400).json({ message: 'Field and value are required.' });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid pet ID.' });
    }

    const pet = await Pet.findOne({ _id: id, owner: userId });
    if (!pet) {
      return res.status(404).json({ message: 'Pet not found.' });
    }

    // Update specific field
    switch (field) {
      case 'name':
        pet.name = value;
        break;
      case 'gender':
        pet.gender = value;
        break;
      case 'breed':
        pet.breed = value;
        break;
      case 'size':
        pet.size = value;
        break;
      default:
        pet[field] = value;
    }

    await pet.save();
    res.status(200).json({
      success: true,
      message: 'Pet information updated successfully.',
      pet: { id: pet._id, [field]: pet[field] }
    });

  } catch (error) {
    console.error('Update pet field error:', error);
    res.status(500).json({ message: 'Server error while updating pet information.' });
  }
};

exports.completeOnboarding = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid pet ID.' });
    }

    const pet = await Pet.findOne({ _id: id, owner: userId });
    if (!pet) {
      return res.status(404).json({ message: 'Pet not found.' });
    }

    pet.isCompleted = true;
    await pet.save();

    res.status(200).json({
      success: true,
      message: 'Pet onboarding completed successfully!',
      pet: {
        id: pet._id,
        name: pet.name,
        isCompleted: pet.isCompleted
      }
    });

  } catch (error) {
    console.error('Complete pet onboarding error:', error);
    res.status(500).json({ message: 'Server error while completing pet onboarding.' });
  }
};

exports.deletePet = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid pet ID.' });
    }

    const pet = await Pet.findOne({ _id: id, owner: userId });
    if (!pet) {
      return res.status(404).json({ message: 'Pet not found.' });
    }

    pet.status = 'deleted';
    await pet.save();

    res.status(200).json({
      success: true,
      message: 'Pet removed successfully.'
    });

  } catch (error) {
    console.error('Delete pet error:', error);
    res.status(500).json({ message: 'Server error while deleting pet.' });
  }
};

exports.addPetActivity = async (req, res) => {
  try {
    const { id } = req.params;
    const { type, description, duration, notes } = req.body;
    const userId = req.user.id;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid pet ID.' });
    }

    const pet = await Pet.findOne({ _id: id, owner: userId });
    if (!pet) {
      return res.status(404).json({ message: 'Pet not found.' });
    }

    pet.addActivity(type, description, { duration, notes });
    await pet.save();

    res.status(200).json({
      success: true,
      message: 'Activity added successfully.'
    });

  } catch (error) {
    console.error('Add pet activity error:', error);
    res.status(500).json({ message: 'Server error while adding activity.' });
  }
};

exports.getPetStats = async (req, res) => {
  try {
    const userId = req.user.id;

    const stats = await Pet.aggregate([
      { $match: { owner: mongoose.Types.ObjectId(userId), status: 'active' } },
      {
        $group: {
          _id: null,
          totalPets: { $sum: 1 },
          completedProfiles: { 
            $sum: { $cond: [{ $eq: ['$isCompleted', true] }, 1, 0] } 
          }
        }
      }
    ]);

    const result = stats[0] || { totalPets: 0, completedProfiles: 0 };

    res.status(200).json({
      success: true,
      stats: {
        total: result.totalPets,
        completed: result.completedProfiles,
        incomplete: result.totalPets - result.completedProfiles
      }
    });

  } catch (error) {
    console.error('Get pet stats error:', error);
    res.status(500).json({ message: 'Server error while fetching pet statistics.' });
  }
};