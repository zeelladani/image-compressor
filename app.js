document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const dropArea = document.getElementById('drop-area');
    const fileInput = document.getElementById('fileInput');
    const fileList = document.getElementById('fileList');
    const generateBtn = document.getElementById('generateBtn');
    const downloadBtn = document.getElementById('downloadBtn');
    const sizeInput = document.getElementById('size');
    const sizeUnit = document.getElementById('size-unit');
    const formatSelect = document.getElementById('format-select');
    const progressContainer = document.getElementById('progressContainer');
    const progressBar = document.getElementById('progressBar');
    const progressPercentage = document.getElementById('progressPercentage');
    const themeToggle = document.getElementById('themeToggle');
    const browseBtn = document.querySelector('.browse-btn');

    // Theme Toggle Functionality
    themeToggle.addEventListener('click', toggleTheme);

    function toggleTheme() {
        const isDarkTheme = document.body.classList.contains('dark-theme');
        
        if (isDarkTheme) {
            document.body.classList.remove('dark-theme');
            document.body.classList.add('light-theme');
            themeToggle.innerHTML = '<i class="fas fa-sun"></i>'; // Sun icon for light theme
            localStorage.setItem('theme', 'light');
        } else {
            document.body.classList.remove('light-theme');
            document.body.classList.add('dark-theme');
            themeToggle.innerHTML = '<i class="fas fa-moon"></i>'; // Moon icon for dark theme
            localStorage.setItem('theme', 'dark');
        }
    }

    // Set initial theme - default to dark
    function setInitialTheme() {
        const savedTheme = localStorage.getItem('theme');
        
        if (savedTheme === 'light') {
            // Use light theme if explicitly set
            document.body.classList.add('light-theme');
            document.body.classList.remove('dark-theme');
            themeToggle.innerHTML = '<i class="fas fa-sun"></i>'; // Sun icon for light theme
        } else {
            // Default to dark theme
            document.body.classList.add('dark-theme');
            document.body.classList.remove('light-theme');
            themeToggle.innerHTML = '<i class="fas fa-moon"></i>'; // Moon icon for dark theme
            
            // Save dark theme as default if no preference exists
            if (!savedTheme) {
                localStorage.setItem('theme', 'dark');
            }
        }
    }

    setInitialTheme();

    // Image Compression Functionality
    let files = [];

    // FIX: Prevent multiple file dialogs
    browseBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        fileInput.click();
    });
    
    // Stop dropArea from also triggering fileInput.click() when browseBtn is clicked
    dropArea.addEventListener('click', (e) => {
        if (e.target !== browseBtn && !browseBtn.contains(e.target)) {
            fileInput.click();
        }
    });
    
    fileInput.addEventListener('change', (e) => handleFiles(e.target.files));
    
    dropArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropArea.classList.add('dragover');
    });
    
    dropArea.addEventListener('dragleave', () => {
        dropArea.classList.remove('dragover');
    });
    
    dropArea.addEventListener('drop', (e) => {
        e.preventDefault();
        dropArea.classList.remove('dragover');
        handleFiles(e.dataTransfer.files);
    });

    function handleFiles(fileInput) {
        const newFiles = Array.from(fileInput);
        newFiles.forEach((file) => {
            if (!files.some((f) => f.name === file.name) && file.type.startsWith('image/')) {
                files.push(file);
            }
        });
        updateFileList();
    }

    function updateFileList() {
        if (files.length === 0) {
            fileList.innerHTML = '<li class="empty-list">No files selected</li>';
            return;
        }

        fileList.innerHTML = '';
        files.forEach((file, index) => {
            const li = document.createElement('li');
            
            const fileInfo = document.createElement('div');
            fileInfo.className = 'file-info';
            
            const fileNumber = document.createElement('span');
            fileNumber.className = 'file-number';
            fileNumber.textContent = `${index + 1}.`;
            
            const fileName = document.createElement('span');
            fileName.className = 'file-name';
            
            const fileLink = document.createElement('a');
            fileLink.href = '#';
            fileLink.textContent = `${file.name} (${formatFileSize(file.size)})`;
            fileLink.onclick = (e) => {
                e.preventDefault();
                openImage(index);
            };
            
            fileName.appendChild(fileLink);
            fileInfo.appendChild(fileNumber);
            fileInfo.appendChild(fileName);
            
            const fileActions = document.createElement('div');
            fileActions.className = 'file-actions';
            
            const removeBtn = document.createElement('button');
            removeBtn.className = 'remove-btn';
            removeBtn.innerHTML = '<i class="fas fa-times"></i>';
            removeBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                removeFile(index);
            };
            
            fileActions.appendChild(removeBtn);
            
            li.appendChild(fileInfo);
            li.appendChild(fileActions);
            fileList.appendChild(li);
        });
    }

    function formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        else if (bytes < 1048576) return (bytes / 1024).toFixed(2) + ' KB';
        else return (bytes / 1048576).toFixed(2) + ' MB';
    }

    function openImage(index) {
        const reader = new FileReader();
        reader.onload = () => {
            const newTab = window.open();
            newTab.document.body.innerHTML = `<img src="${reader.result}" alt="Image" style="max-width:100%; height:auto;">`;
        };
        reader.readAsDataURL(files[index]);
    }

    function removeFile(index) {
        files.splice(index, 1);
        updateFileList();
    }

    generateBtn.addEventListener('click', async () => {
        if (files.length === 0) {
            alert('Please select at least one image!');
            return;
        }

        if (!sizeInput.value) {
            alert('Please specify the target size!');
            return;
        }

        const targetSize = sizeInput.value * (sizeUnit.value === 'KB' ? 1024 : 1024 * 1024);
        const outputFormat = formatSelect.value;
        
        progressContainer.hidden = false;
        progressBar.value = 0;
        progressPercentage.textContent = '0%';

        const compressedFiles = [];
        for (let i = 0; i < files.length; i++) {
            try {
                const compressedImage = await compressImageToTargetSize(files[i], targetSize, outputFormat);
                compressedFiles.push({
                    blob: compressedImage,
                    name: files[i].name,
                    originalSize: files[i].size,
                    compressedSize: compressedImage.size,
                    format: outputFormat
                });

                const progress = Math.floor(((i + 1) / files.length) * 100);
                progressBar.value = progress;
                progressPercentage.textContent = `${progress}%`;
            } catch (error) {
                console.error(`Error compressing ${files[i].name}:`, error);
            }
        }

        if (compressedFiles.length) {
            downloadBtn.innerHTML = compressedFiles.length > 1 
                ? '<i class="fas fa-download"></i> Download All' 
                : '<i class="fas fa-download"></i> Download Image';
                
            downloadBtn.onclick = () => {
                compressedFiles.length > 1 
                    ? downloadZip(compressedFiles) 
                    : downloadSingleFile(compressedFiles[0]);
            };
            downloadBtn.hidden = false;
        } else {
            alert('No files were compressed.');
        }
    });

    // Improved compression function to accurately hit target size
    async function compressImageToTargetSize(file, targetSize, outputFormat) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.onload = () => {
                    // Initialize canvas
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');
                    
                    // Set initial dimensions
                    let width = img.width;
                    let height = img.height;
                    
                    // If image is very large, scale it down first
                    const MAX_DIMENSION = 3000;
                    if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
                        const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
                        width = Math.floor(width * ratio);
                        height = Math.floor(height * ratio);
                    }
                    
                    canvas.width = width;
                    canvas.height = height;
                    ctx.drawImage(img, 0, 0, width, height);
                    
                    // Binary search to find optimal quality
                    let min = 0;
                    let max = 1;
                    let mid = 0.7; // Start with a decent quality
                    let bestBlob = null;
                    let bestQuality = 0;
                    let bestDiff = Infinity;
                    let iteration = 0;
                    const MAX_ITERATIONS = 10;
                    
                    // Get the correct MIME type based on format
                    let mimeType;
                    switch (outputFormat.toLowerCase()) {
                        case 'png':
                            mimeType = 'image/png';
                            break;
                        case 'webp':
                            mimeType = 'image/webp';
                            break;
                        case 'jpeg':
                        case 'jpg':
                        default:
                            mimeType = 'image/jpeg';
                            break;
                    }
                    
                    const compress = (quality) => {
                        let dataUrl;
                        
                        // For PNG, we need a different approach since quality doesn't apply
                        if (mimeType === 'image/png') {
                            // For PNG, scale the dimensions instead of quality
                            const scaledCanvas = document.createElement('canvas');
                            const scaledCtx = scaledCanvas.getContext('2d');
                            const scale = Math.sqrt(quality); // Use sqrt for more gradual scaling
                            
                            const scaledWidth = Math.max(10, Math.floor(width * scale));
                            const scaledHeight = Math.max(10, Math.floor(height * scale));
                            
                            scaledCanvas.width = scaledWidth;
                            scaledCanvas.height = scaledHeight;
                            
                            // Use better quality scaling
                            scaledCtx.imageSmoothingEnabled = true;
                            scaledCtx.imageSmoothingQuality = 'high';
                            scaledCtx.drawImage(img, 0, 0, scaledWidth, scaledHeight);
                            
                            dataUrl = scaledCanvas.toDataURL(mimeType);
                        } else {
                            // For JPEG and WEBP, use quality parameter
                            dataUrl = canvas.toDataURL(mimeType, quality);
                        }
                        
                        const blob = dataUrlToBlob(dataUrl);
                        const diff = Math.abs(blob.size - targetSize);
                        
                        console.log(`Iteration ${iteration+1}: Format=${outputFormat}, Quality=${quality.toFixed(2)}, Size=${formatFileSize(blob.size)}, Target=${formatFileSize(targetSize)}`);
                        
                        // Check if this is closer to target than previous attempts
                        if (diff < bestDiff) {
                            bestDiff = diff;
                            bestBlob = blob;
                            bestQuality = quality;
                        }
                        
                        iteration++;
                        
                        // If we're close enough or out of iterations, stop
                        if (diff < targetSize * 0.02 || iteration >= MAX_ITERATIONS) {
                            resolve(bestBlob);
                            return;
                        }
                        
                        // Binary search next quality level
                        if (blob.size > targetSize) {
                            max = quality;
                            mid = (min + quality) / 2;
                        } else {
                            min = quality;
                            mid = (quality + max) / 2;
                        }
                        
                        compress(mid);
                    };
                    
                    // Start compression
                    compress(mid);
                };
                
                img.onerror = () => reject('Failed to load image');
                img.src = event.target.result;
            };
            
            reader.onerror = () => reject('File reading failed');
            reader.readAsDataURL(file);
        });
    }

    function dataUrlToBlob(dataUrl) {
        const arr = dataUrl.split(',');
        const mime = arr[0].match(/:(.*?);/)[1];
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        
        while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
        }
        
        return new Blob([u8arr], { type: mime });
    }

    function getFileExtension(format) {
        switch (format.toLowerCase()) {
            case 'png': return 'png';
            case 'webp': return 'webp';
            case 'jpeg': 
            case 'jpg':
            default: return 'jpg';
        }
    }

    function downloadSingleFile(fileInfo) {
        const extension = getFileExtension(fileInfo.format);
        const baseName = fileInfo.name.replace(/\.[^/.]+$/, '');
        const fileName = `${baseName}_Compressed.${extension}`;
        
        const a = document.createElement('a');
        a.href = URL.createObjectURL(fileInfo.blob);
        a.download = fileName;
        a.click();
        
        // Log compression results
        const reduction = ((1 - fileInfo.compressedSize / fileInfo.originalSize) * 100).toFixed(1);
        console.log(`
            Original: ${formatFileSize(fileInfo.originalSize)}
            Compressed: ${formatFileSize(fileInfo.compressedSize)} (${fileInfo.format})
            Reduction: ${reduction}%
        `);
    }

    function downloadZip(files) {
        const zip = new JSZip();
        
        // Calculate total size statistics
        let originalTotal = 0;
        let compressedTotal = 0;
        
        files.forEach((file) => {
            const extension = getFileExtension(file.format);
            const baseName = file.name.replace(/\.[^/.]+$/, '');
            const fileName = `${baseName}_Compressed.${extension}`;
            
            zip.file(fileName, file.blob);
            originalTotal += file.originalSize;
            compressedTotal += file.compressedSize;
        });

        // Get the current date in DD-MM-YYYY format
        const currentDate = new Date();
        const dd = String(currentDate.getDate()).padStart(2, '0');
        const mm = String(currentDate.getMonth() + 1).padStart(2, '0');
        const yyyy = currentDate.getFullYear();

        const zipFileName = `Compressed-Images_${dd}-${mm}-${yyyy}.zip`;

        zip.generateAsync({ type: 'blob' }).then((content) => {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(content);
            a.download = zipFileName;
            a.click();
            
            // Display compression summary
            const reduction = ((1 - compressedTotal / originalTotal) * 100).toFixed(1);
            console.log(`
                Total files: ${files.length}
                Original size: ${formatFileSize(originalTotal)}
                Compressed size: ${formatFileSize(compressedTotal)} (${formatSelect.value})
                Reduction: ${reduction}%
            `);
        });
    }

    // Initialize empty file list
    updateFileList();
});