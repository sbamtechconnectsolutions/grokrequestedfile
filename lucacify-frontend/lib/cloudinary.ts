// lib/cloudinary.ts - LATEST FILE - COMPLETE FIX
interface CloudinaryUploadResponse {
  secure_url: string;
  public_id: string;
  width?: number;
  height?: number;
  format: string;
  resource_type: string;
  bytes: number;
}

interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

interface UploadOptions {
  transformation?: Record<string, any>;
  maxFileSize?: number;
  allowedFormats?: string[];
}

export class CloudinaryUploader {
  private cloudName: string;
  private uploadPreset: string;

  constructor() {
    this.cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || '';
    this.uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || '';
  }

  async uploadFile(
    file: File,
    options: UploadOptions = {},
    onProgress?: (progress: UploadProgress) => void
  ): Promise<CloudinaryUploadResponse> {
    if (!this.cloudName) {
      throw new Error('Cloudinary cloud name not configured. Please check your environment variables.');
    }

    if (!this.uploadPreset) {
      throw new Error('Cloudinary upload preset not configured. Please check your environment variables.');
    }

    // Validate file size
    const maxSize = options.maxFileSize || 10 * 1024 * 1024; // 10MB default
    if (file.size > maxSize) {
      throw new Error(`File size exceeds ${Math.round(maxSize / 1024 / 1024)}MB limit`);
    }

    // Validate file format if specified
    if (options.allowedFormats) {
      const fileExtension = file.name.split('.').pop()?.toLowerCase();
      if (!fileExtension || !options.allowedFormats.includes(fileExtension)) {
        throw new Error(`File format not allowed. Accepted formats: ${options.allowedFormats.join(', ')}`);
      }
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', this.uploadPreset);

    // FIXED: Only add transformation if it's safe
    if (options.transformation) {
      try {
        const transformationString = this.buildTransformationString(options.transformation);
        if (transformationString) {
          formData.append('transformation', transformationString);
        }
      } catch (error) {
        console.warn('Skipping transformation due to error:', error);
        // Continue without transformation rather than failing
      }
    }

    // Determine resource type
    const resourceType = file.type.startsWith('image/') ? 'image' : 
                        file.type.startsWith('video/') ? 'video' : 'raw';

    const uploadUrl = `https://api.cloudinary.com/v1_1/${this.cloudName}/${resourceType}/upload`;

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      // Track upload progress
      if (onProgress) {
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const progress: UploadProgress = {
              loaded: event.loaded,
              total: event.total,
              percentage: Math.round((event.loaded / event.total) * 100)
            };
            onProgress(progress);
          }
        });
      }

      xhr.addEventListener('load', () => {
        if (xhr.status === 200) {
          try {
            const response: CloudinaryUploadResponse = JSON.parse(xhr.responseText);
            resolve(response);
          } catch (error) {
            reject(new Error('Failed to parse upload response'));
          }
        } else {
          try {
            const errorResponse = JSON.parse(xhr.responseText);
            reject(new Error(errorResponse.error?.message || `Upload failed with status: ${xhr.status}`));
          } catch {
            reject(new Error(`Upload failed with status: ${xhr.status}`));
          }
        }
      });

      xhr.addEventListener('error', () => {
        reject(new Error('Network error during upload'));
      });

      xhr.addEventListener('abort', () => {
        reject(new Error('Upload was aborted'));
      });

      xhr.open('POST', uploadUrl);
      xhr.send(formData);
    });
  }

  // LATEST: Safe transformation string builder with full validation
  private buildTransformationString(transformation: Record<string, any>): string {
    const parts: string[] = [];
    
    // Valid transformation parameters
    const validParams = {
      width: (val: any) => {
        const num = Number(val);
        return !isNaN(num) && num > 0 ? `w_${num}` : null;
      },
      height: (val: any) => {
        const num = Number(val);
        return !isNaN(num) && num > 0 ? `h_${num}` : null;
      },
      crop: (val: any) => {
        const validCrops = ['scale', 'fit', 'limit', 'mfit', 'fill', 'lfill', 'pad', 'lpad', 'mpad', 'crop', 'thumb', 'imagga_crop', 'imagga_scale'];
        return validCrops.includes(String(val)) ? `c_${val}` : null;
      },
      gravity: (val: any) => {
        const validGravities = ['auto', 'face', 'faces', 'center', 'north', 'south', 'east', 'west', 'north_east', 'north_west', 'south_east', 'south_west'];
        return validGravities.includes(String(val)) ? `g_${val}` : null;
      },
      quality: (val: any) => {
        if (val === 'auto') return 'q_auto';
        const num = Number(val);
        return !isNaN(num) && num >= 1 && num <= 100 ? `q_${num}` : null;
      },
      fetch_format: (val: any) => {
        return val === 'auto' ? 'f_auto' : null;
      },
      format: (val: any) => {
        const validFormats = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'auto'];
        return validFormats.includes(String(val)) ? `f_${val}` : null;
      }
    };
    
    for (const [key, value] of Object.entries(transformation)) {
      // Skip undefined, null, or empty values
      if (value === undefined || value === null || value === '') {
        continue;
      }
      
      // Use validation function if available
      if (validParams[key as keyof typeof validParams]) {
        const result = validParams[key as keyof typeof validParams](value);
        if (result) {
          parts.push(result);
        }
      }
      // Skip unknown parameters to avoid errors
    }
    
    return parts.join(',');
  }

  // FIXED: Avatar-specific upload method (NO TRANSFORMATIONS)
  async uploadAvatar(
    file: File,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<CloudinaryUploadResponse> {
    // Upload avatar WITHOUT any transformations to avoid width parameter issues
    return this.uploadFile(file, {
      maxFileSize: 5 * 1024 * 1024, // 5MB
      allowedFormats: ['jpg', 'jpeg', 'png', 'webp']
      // NO transformation parameter - let Cloudinary handle it naturally
    }, onProgress);
  }

  // ADDED: Service provider profile upload method (NO TRANSFORMATIONS)
  async uploadProfilePicture(
    file: File,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<CloudinaryUploadResponse> {
    // Upload profile picture WITHOUT any transformations to avoid parameter issues
    return this.uploadFile(file, {
      maxFileSize: 5 * 1024 * 1024, // 5MB
      allowedFormats: ['jpg', 'jpeg', 'png', 'webp']
      // NO transformation parameter - upload as-is
    }, onProgress);
  }

  // Main method for uploading images (NO TRANSFORMATIONS FOR UNSIGNED UPLOADS)
  async uploadImage(
    file: File,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<CloudinaryUploadResponse> {
    // FIXED: No transformations for unsigned uploads - let upload preset handle it
    return this.uploadFile(file, {
      maxFileSize: 5 * 1024 * 1024, // 5MB
      allowedFormats: ['jpg', 'jpeg', 'png', 'webp']
      // NO transformation parameter - upload preset will handle transformations
    }, onProgress);
  }

  // Method for uploading any file type
  async uploadAnyFile(
    file: File,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<CloudinaryUploadResponse> {
    return this.uploadFile(file, {
      maxFileSize: 15 * 1024 * 1024 // 15MB for any file
    }, onProgress);
  }

  // FIXED: Generate optimized URLs for displaying images
  generateOptimizedUrl(
    publicId: string, 
    options: {
      width?: number;
      height?: number;
      crop?: string;
      quality?: string;
      format?: string;
    } = {}
  ): string {
    if (!this.cloudName) {
      return '';
    }

    const {
      width,
      height,
      crop = 'limit',
      quality = 'auto',
      format = 'auto'
    } = options;

    let transformationParts = [`q_${quality}`, `f_${format}`];
    
    // Only add width if it's a valid positive number
    if (width && typeof width === 'number' && width > 0) {
      transformationParts.push(`w_${width}`);
    }
    
    // Only add height if it's a valid positive number  
    if (height && typeof height === 'number' && height > 0) {
      transformationParts.push(`h_${height}`);
    }
    
    // Only add crop if we have width or height
    if (crop && ((width && width > 0) || (height && height > 0))) {
      transformationParts.push(`c_${crop}`);
    }

    const transformation = transformationParts.join(',');
    
    return `https://res.cloudinary.com/${this.cloudName}/image/upload/${transformation}/${publicId}`;
  }

  async deleteImage(publicId: string): Promise<void> {
    // Note: Deletion requires server-side implementation with API secret
    console.warn('Image deletion should be implemented server-side for security');
    console.log('Public ID to delete:', publicId);
  }
}

export const cloudinaryUploader = new CloudinaryUploader();