import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Generate JWT Token
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE || '7d'
    });
};

const publicUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    gender: user.gender,
    dateOfBirth: user.dateOfBirth,
    createdAt: user.createdAt
});

// @desc    Register new user
// @route   POST /api/auth/signup
// @access  Public
export const signup = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Validate input
        if ([name, email, password].some((v) => typeof v !== 'string' || !v.trim())) {
            return res.status(400).json({
                status: 'error',
                message: 'Please provide name, email, and password'
            });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                status: 'error',
                message: 'User already exists with this email'
            });
        }

        // Create user
        const user = await User.create({
            name,
            email,
            password
        });

        // Generate token
        const token = generateToken(user._id);

        res.status(201).json({
            status: 'success',
            message: 'User registered successfully',
            data: {
                user: publicUser(user),
                token
            }
        });
    } catch (error) {
        console.error('Signup error:', error);

        // Two signups with the same email at the same moment
        if (error.code === 11000) {
            return res.status(400).json({
                status: 'error',
                message: 'User already exists with this email'
            });
        }

        // Handle validation errors
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                status: 'error',
                message: messages.join(', ')
            });
        }

        res.status(500).json({
            status: 'error',
            message: 'Error creating user. Please try again.'
        });
    }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate input
        if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
            return res.status(400).json({
                status: 'error',
                message: 'Please provide email and password'
            });
        }

        // Find user and include password field
        const user = await User.findOne({ email }).select('+password');

        if (!user) {
            return res.status(401).json({
                status: 'error',
                message: 'Invalid email or password'
            });
        }

        // Check password
        const isPasswordCorrect = await user.comparePassword(password);

        if (!isPasswordCorrect) {
            return res.status(401).json({
                status: 'error',
                message: 'Invalid email or password'
            });
        }

        // Generate token
        const token = generateToken(user._id);

        res.status(200).json({
            status: 'success',
            message: 'Login successful',
            data: {
                user: publicUser(user),
                token
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error logging in. Please try again.'
        });
    }
};

// @desc    Update user profile
// @route   PATCH /api/auth/me
// @access  Private
export const updateProfile = async (req, res) => {
    try {
        const { name, gender, dateOfBirth } = req.body;

        if (typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({
                status: 'error',
                message: 'Name is required'
            });
        }

        const updateFields = { name: name.trim() };
        // An empty string clears the field; a missing field leaves it unchanged
        if (gender !== undefined) updateFields.gender = gender || null;
        if (dateOfBirth !== undefined) updateFields.dateOfBirth = dateOfBirth || null;

        const user = await User.findByIdAndUpdate(
            req.user.id,
            updateFields,
            { returnDocument: 'after', runValidators: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({
                status: 'error',
                message: 'User not found'
            });
        }

        res.status(200).json({
            status: 'success',
            message: 'Profile updated successfully',
            data: {
                user: publicUser(user)
            }
        });
    } catch (error) {
        console.error('Update profile error:', error);

        if (error.name === 'CastError') {
            return res.status(400).json({ status: 'error', message: 'Invalid profile value' });
        }

        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map((err) => err.message);
            return res.status(400).json({
                status: 'error',
                message: messages.join(', ')
            });
        }

        res.status(500).json({
            status: 'error',
            message: 'Error updating profile'
        });
    }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        res.status(200).json({
            status: 'success',
            data: {
                user: publicUser(user)
            }
        });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching user data'
        });
    }
};
