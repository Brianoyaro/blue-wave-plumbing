import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import imageCompression from "browser-image-compression";
import { toast } from "react-toastify";

const ItemUpdate = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "",
    images: [],
  });

  const [previewImages, setPreviewImages] = useState([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const backendURL = import.meta.env.VITE_BACKEND_URL;

  // Fetch existing item data
  useEffect(() => {
    axios
      .get(`${backendURL}/${id}`)
      .then((res) => {
        const item = res.data;
        setFormData({
          name: item.name || "",
          description: item.description || "",
          category: item.category || "",
          images: [], // We'll handle new uploads separately
        });
        setPreviewImages(item.images || []);
      })
      .catch((err) => console.error(err));
  }, [id]);

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  // Compress images before upload
  const compressImages = async (files) => {
    const options = {
      maxSizeMB: 1,
      maxWidthOrHeight: 1920,
      useWebWorker: true
    };

    console.log("🔧 [COMPRESSION] Starting image compression...");
    console.log(`📦 [COMPRESSION] Input: ${files.length} files, ${(files.reduce((sum, f) => sum + f.size, 0) / 1024 / 1024).toFixed(2)}MB total`);

    const compressedFiles = [];
    for (let file of files) {
      try {
        const originalSize = file.size / 1024 / 1024;
        const compressed = await imageCompression(file, options);
        const compressedSize = compressed.size / 1024 / 1024;
        const ratio = ((1 - compressedSize / originalSize) * 100).toFixed(1);
        
        compressedFiles.push(compressed);
        console.log(`✅ [COMPRESSION] ${file.name}: ${originalSize.toFixed(2)}MB → ${compressedSize.toFixed(2)}MB (${ratio}% reduction)`);
      } catch (error) {
        console.error(`❌ [COMPRESSION] Failed to compress ${file.name}:`, error);
        compressedFiles.push(file); // fallback to original
      }
    }
    
    const totalCompressed = compressedFiles.reduce((sum, f) => sum + f.size, 0) / 1024 / 1024;
    console.log(`✨ [COMPRESSION] Complete! Output: ${compressedFiles.length} files, ${totalCompressed.toFixed(2)}MB total`);
    return compressedFiles;
  };

  // Handle file input
  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files);
    console.log(`📂 [FILE SELECT] ${files.length} file(s) selected`);
    console.log(`📊 [FILE SELECT] Total size: ${(files.reduce((sum, f) => sum + f.size, 0) / 1024 / 1024).toFixed(2)}MB`);
    files.forEach(f => console.log(`  - ${f.name}: ${(f.size / 1024 / 1024).toFixed(2)}MB (${f.type})`));
    
    setIsCompressing(true);

    try {
      const compressedFiles = await compressImages(files);
      setFormData({ ...formData, images: compressedFiles });

      // Preview new images
      const previews = compressedFiles.map((file) => URL.createObjectURL(file));
      setPreviewImages(previews);
      console.log("✅ [FILE SELECT] Compression complete and previews ready");
    } catch (error) {
      console.error("Error during image compression:", error);
      toast.error("⚠️ Error processing images. Please try again.", {
        position: "top-right",
        autoClose: 4000,
      });
    } finally {
      setIsCompressing(false);
    }
  };

  // Submit form
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Prevent double submission
    if (isUploading || isCompressing) {
      toast.warning("Please wait for the current operation to complete.", {
        position: "top-right",
        autoClose: 2000,
      });
      return;
    }

    console.log("🚀 [UPDATE] Starting item update...");
    console.log("📝 [UPDATE] Item ID:", id);
    console.log("📝 [UPDATE] Form data:", {
      name: formData.name,
      category: formData.category,
      imageCount: formData.images.length,
      imageSize: formData.images.reduce((sum, f) => sum + f.size, 0) / 1024 / 1024
    });

    const data = new FormData();
    Object.keys(formData).forEach((key) => {
      if (key === "images") {
        formData.images.forEach((file) => {
          data.append("images", file);
          console.log(`📦 [UPDATE] Appending image: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)}MB)`);
        });
      } else {
        data.append(key, formData[key]);
      }
    });

    setIsUploading(true);

    try {
      console.log("📤 [UPDATE] Sending PUT request to backend...");
      await axios.put(`${backendURL}/${id}`, data, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 30000,
      });
      console.log("✅ [UPDATE] Success! Item updated");
      toast.success("Item updated successfully!", {
        position: "top-right",
        autoClose: 3000,
      });
      navigate("/");
    } catch (error) {
      console.error("❌ [UPDATE] Error occurred!");
      console.error("📍 [ERROR] Error type:", error.name);
      console.error("💬 [ERROR] Message:", error.message);
      console.error("🔧 [ERROR] Code:", error.code);
      
      if (error.response) {
        // Server responded with error status
        console.error("🚨 [RESPONSE] Status:", error.response.status);
        console.error("🚨 [RESPONSE] Headers:", error.response.headers);
        console.error("🚨 [RESPONSE] Data:", error.response.data);
      } else if (error.request) {
        // Request made but no response
        console.error("📡 [REQUEST] No response received");
        console.error("📡 [REQUEST] Status:", error.request.status);
        console.error("📡 [REQUEST] Status text:", error.request.statusText);
        console.error("📡 [REQUEST] Response text:", error.request.responseText);
      } else {
        console.error("⚙️ [SETUP] Error in request setup:", error);
      }
      
      console.error("🔍 [DEBUG] Full error object:", error);
      toast.error("❌ Failed to update item. Check browser console for details.", {
        position: "top-right",
        autoClose: 5000,
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-6 sm:py-8 px-4 sm:px-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl mx-auto bg-white p-5 sm:p-8 rounded-2xl shadow-lg"
      >
        <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-center mb-6 sm:mb-8 text-blue-700">
          Update Item
        </h2>

        {/* Item Name */}
        <div className="mb-5 sm:mb-6">
          <label className="block text-gray-700 font-semibold text-sm sm:text-base mb-2">
            Item Name *
          </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            placeholder="Enter item name"
            className="w-full px-4 py-3 sm:py-4 text-base sm:text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none transition"
          />
        </div>

        {/* Description */}
        <div className="mb-5 sm:mb-6">
          <label className="block text-gray-700 font-semibold text-sm sm:text-base mb-2">
            Description *
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            required
            placeholder="Enter item description"
            rows="4"
            className="w-full px-4 py-3 sm:py-4 text-base sm:text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none transition resize-none"
          ></textarea>
        </div>

        {/* Category */}
        <div className="mb-5 sm:mb-6">
          <label className="block text-gray-700 font-semibold text-sm sm:text-base mb-2">
            Category *
          </label>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            required
            className="w-full px-4 py-3 sm:py-4 text-base sm:text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none transition bg-white"
          >
            <option value="">-- Select Category --</option>
            <option value="PPR pipes & PPR fittings">PPR pipes & PPR fittings</option>
            <option value="GI pipes & GI fittings">GI pipes & GI fittings</option>
            <option value="HDPE pipes & HDPE fittings">HDPE pipes & HDPE fittings</option>
            <option value="gutters & accessories">gutters & accessories</option>
            <option value="Toilet & Accessories">Toilet & Accessories</option>
            <option value="modern taps and sinks">modern taps and sinks</option>
            <option value="General Items">General Items</option>
            <option value="Waste pipes & Fittings">Waste pipes & Fittings</option>
            <option value="Electrical Equipment">Electrical Equipment</option>
          </select>
        </div>

        {/* Upload Images */}
        <div className="mb-5 sm:mb-6">
          <label className="block text-gray-700 font-semibold text-sm sm:text-base mb-2">
            Upload New Images
            {isCompressing && (
              <span className="text-blue-600 text-xs sm:text-sm font-normal ml-2">
                (Compressing...)
              </span>
            )}
          </label>
          <p className="text-xs sm:text-sm text-gray-600 mb-3">
            Leave blank to keep existing images
          </p>
          <input
            type="file"
            name="images"
            multiple
            onChange={handleFileChange}
            disabled={isCompressing}
            accept="image/*"
            className="w-full px-4 py-3 text-sm sm:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none transition disabled:opacity-50 disabled:cursor-not-allowed file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
          {isCompressing && (
            <p className="text-blue-600 text-xs sm:text-sm mt-2 flex items-center">
              <svg className="w-4 h-4 mr-1 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Processing and compressing images...
            </p>
          )}
          
          {/* Image Previews */}
          {previewImages.length > 0 && (
            <div className="mt-4">
              <p className="text-sm text-gray-600 mb-3">Current/Preview ({previewImages.length} image{previewImages.length !== 1 ? 's' : ''}):</p>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 sm:gap-3">
                {previewImages.map((src, index) => (
                  <div
                    key={index}
                    className="relative group"
                  >
                    <img
                      src={src}
                      alt={`Preview ${index + 1}`}
                      className="w-full aspect-square object-contain bg-gray-50 rounded-lg border border-gray-200 hover:border-blue-400 transition"
                    />
                    <div className="text-xs text-gray-500 text-center mt-1 group-hover:text-gray-700">
                      #{index + 1}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
          <button
            type="submit"
            disabled={isCompressing || isUploading}
            className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold py-3 sm:py-4 px-6 rounded-lg transition transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 text-base sm:text-lg flex items-center justify-center"
          >
            {isCompressing ? (
              <>
                <svg className="w-5 h-5 mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Processing...
              </>
            ) : isUploading ? (
              <>
                <svg className="w-5 h-5 mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Updating...
              </>
            ) : (
              <>
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Update Item
              </>
            )}
          </button>
          
          <button
            type="button"
            onClick={() => navigate("/")}
            disabled={isUploading}
            className="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 sm:py-4 px-6 rounded-lg transition text-base sm:text-lg flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default ItemUpdate;
