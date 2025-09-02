class ImageProcessor {
    constructor() {
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
    }

    async preprocessImage(file, options = {}) {
        const {
            resize = true,
            maxWidth = 1200,
            maxHeight = 1200,
            grayscale = false,
            enhanceContrast = true,
            denoise = false
        } = options;

        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                try {
                    // Calculate new dimensions
                    let { width, height } = this.calculateDimensions(img, maxWidth, maxHeight, resize);
                    
                    // Set canvas size
                    this.canvas.width = width;
                    this.canvas.height = height;
                    
                    // Draw image
                    this.ctx.drawImage(img, 0, 0, width, height);
                    
                    // Apply preprocessing
                    if (grayscale) this.applyGrayscale();
                    if (enhanceContrast) this.enhanceContrast();
                    if (denoise) this.applyDenoising();
                    
                    // Convert back to blob
                    this.canvas.toBlob(resolve, 'image/png', 0.9);
                } catch (error) {
                    reject(error);
                }
            };
            img.onerror = reject;
            img.src = URL.createObjectURL(file);
        });
    }

    calculateDimensions(img, maxWidth, maxHeight, resize) {
        let { width, height } = img;
        
        if (!resize) return { width, height };
        
        // Calculate aspect ratio
        const aspectRatio = width / height;
        
        if (width > maxWidth) {
            width = maxWidth;
            height = width / aspectRatio;
        }
        
        if (height > maxHeight) {
            height = maxHeight;
            width = height * aspectRatio;
        }
        
        return { width: Math.round(width), height: Math.round(height) };
    }

    applyGrayscale() {
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        const data = imageData.data;
        
        for (let i = 0; i < data.length; i += 4) {
            const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
            data[i] = gray;     // Red
            data[i + 1] = gray; // Green
            data[i + 2] = gray; // Blue
        }
        
        this.ctx.putImageData(imageData, 0, 0);
    }

    enhanceContrast(factor = 1.2) {
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        const data = imageData.data;
        
        for (let i = 0; i < data.length; i += 4) {
            data[i] = Math.min(255, Math.max(0, (data[i] - 128) * factor + 128));     // Red
            data[i + 1] = Math.min(255, Math.max(0, (data[i + 1] - 128) * factor + 128)); // Green
            data[i + 2] = Math.min(255, Math.max(0, (data[i + 2] - 128) * factor + 128)); // Blue
        }
        
        this.ctx.putImageData(imageData, 0, 0);
    }

    applyDenoising() {
        // Simple median filter for noise reduction
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        const data = imageData.data;
        const width = this.canvas.width;
        const height = this.canvas.height;
        const newData = new Uint8ClampedArray(data);
        
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                for (let c = 0; c < 3; c++) { // RGB channels
                    const neighbors = [];
                    for (let dy = -1; dy <= 1; dy++) {
                        for (let dx = -1; dx <= 1; dx++) {
                            const idx = ((y + dy) * width + (x + dx)) * 4 + c;
                            neighbors.push(data[idx]);
                        }
                    }
                    neighbors.sort((a, b) => a - b);
                    const idx = (y * width + x) * 4 + c;
                    newData[idx] = neighbors[4]; // Median value
                }
            }
        }
        
        const newImageData = new ImageData(newData, width, height);
        this.ctx.putImageData(newImageData, 0, 0);
    }

    getPreprocessedImageUrl() {
        return this.canvas.toDataURL('image/png');
    }
}
