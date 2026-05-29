const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve main app static files
app.use(express.static(path.join(__dirname)));

const DATA_DIR = process.env.DATA_DIR || __dirname;

// Ensure uploads directory exists
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(DATA_DIR, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Serve uploaded files statically
app.use('/uploads', express.static(UPLOADS_DIR));

// Configure Multer for file storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    // Keep original extension, generate unique name
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, 'img-' + uniqueSuffix + ext);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|gif|webp/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only images are allowed (jpeg, jpg, png, gif, webp)'));
  }
});

// Upload API
app.post('/api/upload', upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload an image file' });
    }
    
    // Construct the public URL dynamically based on the current host and protocol
    const host = req.get('host');
    const protocol = req.protocol;
    const imageUrl = `${protocol}://${host}/uploads/${req.file.filename}`;
    
    res.json({
      success: true,
      url: imageUrl,
      filename: req.file.filename
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Data persistence database file path
const DATA_FILE = process.env.DATA_FILE || path.join(DATA_DIR, 'data.json');

// Default initial state
const DEFAULT_DATA = {
  navLogo: './rect_logo.jpeg',
  categories: [
    { name: 'Biryani', image: './879092970fe224f734b11609174f6b95.jpg' },
    { name: 'pizza', image: './pizza.jpg' },
    { name: 'Burger', image: './burger.jpg' },
    { name: 'chinese', image: './chinese.jpg' },
    { name: 'Indian', image: './indian.jpg' }
  ],
  restaurants: [
    {
      name: 'Paradise Biryani',
      cuisine: 'Biryani, North Indian',
      image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?q=80&w=1200&auto=format&fit=crop',
      time: '25-35',
      rating: '4.3',
      offer: '20',
      price: '₹₹'
    },
    {
      name: 'Pizza Corner',
      cuisine: 'Pizza, Fast Food',
      image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=1200&auto=format&fit=crop',
      time: '20-30',
      rating: '4.2',
      offer: '15',
      price: '₹₹'
    },
    {
      name: 'Burger Hub',
      cuisine: 'Burger, Fast Food',
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=1200&auto=format&fit=crop',
      time: '15-25',
      rating: '4.4',
      offer: '10',
      price: '₹'
    },
    {
      name: 'Chinese Wok',
      cuisine: 'Chinese, Asian',
      image: 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?q=80&w=1200&auto=format&fit=crop',
      time: '20-30',
      rating: '4.1',
      offer: '20',
      price: '₹₹'
    }
  ],
  banners: [
    { title: 'Banner 1', image: './img1.jpeg', link: 'https://docs.google.com/forms/d/e/1FAIpQLSf_62bEdRhYR2aOTj1vjqNdZp9L2lcWn_KxNzdXcw61G6b-lA/viewform' },
    { title: 'Banner 2', image: './img2.jpeg', link: 'https://docs.google.com/forms/d/e/1FAIpQLSf_62bEdRhYR2aOTj1vjqNdZp9L2lcWn_KxNzdXcw61G6b-lA/viewform' },
    { title: 'Banner 3', image: './img3.jpeg', link: 'https://docs.google.com/forms/d/e/1FAIpQLSf_62bEdRhYR2aOTj1vjqNdZp9L2lcWn_KxNzdXcw61G6b-lA/viewform' }
  ]
};

// Helper to read data safely
function readData() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_DATA, null, 2), 'utf8');
      return DEFAULT_DATA;
    }
    const content = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(content);
  } catch (err) {
    console.error('Error reading data file, returning defaults:', err);
    return DEFAULT_DATA;
  }
}

// Helper to write data safely
function writeData(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error writing data file:', err);
    return false;
  }
}

// GET entire data structure
app.get('/api/data', (req, res) => {
  res.json(readData());
});

// POST to update entire data structure (or individual items)
app.post('/api/data', (req, res) => {
  try {
    const currentData = readData();
    const newData = { ...currentData, ...req.body };
    
    if (writeData(newData)) {
      res.json({ success: true, data: newData });
    } else {
      res.status(500).json({ error: 'Failed to write data to database file.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
});

// Fallback to index.html for root path or fallback routing
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
