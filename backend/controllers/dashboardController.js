

function respondToCloudinaryFailure(res, error, assetName) {
  console.error(`Cloudinary ${assetName} upload failed:`, error.message);
  const message =
    error.http_code === 401
      ? "Cloudinary could not authenticate this upload. Verify the Cloudinary API key and secret in backend/.env, then restart the backend."
      : error.http_code === 403
        ? "Cloudinary authenticated the API request but blocked image uploads. Check the Cloudinary account status and that this API key is allowed to upload images."
        : error.http_code === 400
          ? `Cloudinary could not process this ${assetName}. Try a standard JPEG or PNG under 5 MB.`
          : error.http_code === 420 || error.http_code === 429
            ? "Cloudinary is temporarily rate limiting uploads. Wait a moment and try again."
            : `Could not reach Cloudinary to store this ${assetName}. Check the backend network connection and try again.`;
  return res.status(502).json({ error: message });
}

function uploadAvatarAsset(buffer, publicId) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "devconnect/avatars",
        public_id: publicId,
        overwrite: true,
        resource_type: "image",
        transformation: [
          { width: 640, height: 640, gravity: "auto", crop: "fill" },
        ],
      },
      (error, result) => (error ? reject(error) : resolve(result)),
    );
    stream.end(buffer);
  });
}

function uploadBannerAsset(buffer, publicId) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "devconnect/banners",
        public_id: publicId,
        overwrite: true,
        resource_type: "image",
        transformation: [
          {
            width: 1800,
            height: 650,
            gravity: "auto",
            crop: "fill",
            quality: "auto",
            fetch_format: "auto",
          },
        ],
      },
      (error, result) => (error ? reject(error) : resolve(result)),
    );
    stream.end(buffer);
  });
}

export function getDashboardProfile(req, res) {
  res.json({ user: publicProfile(req.user) });
}

export async function updateProfile(req, res, next) {
  try {
    const updates = {};
    if (typeof req.body.name === "string" && req.body.name.trim())
      updates.name = req.body.name.trim();
    if (typeof req.body.bio === "string") updates.bio = req.body.bio.trim();
    if (
      Array.isArray(req.body.skills) &&
      req.body.skills.every((skill) => typeof skill === "string")
    ) {
      updates.skills = req.body.skills
        .map((skill) => skill.trim())
        .filter(Boolean)
        .slice(0, 20);
    }
    if (profileBanners.has(req.body.profileBannerUrl)) {
      updates.profileBannerUrl = req.body.profileBannerUrl;
      updates.profileBannerPublicId = "";
    }
    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });
    res.json({ user: publicProfile(user) });
  } catch (error) {
    next(error);
  }
}

export async function uploadAvatar(req, res, next) {
  try {
    if (!req.file)
      return res
        .status(400)
        .json({ error: "Choose a JPEG, PNG, WebP, or AVIF image." });
    if (!hasCloudinaryCredentials()) {
      return res
        .status(503)
        .json({
          error:
            "Profile photo uploads need Cloudinary credentials in backend/.env.",
        });
    }

    let uploaded;
    try {
      uploaded = await uploadAvatarAsset(
        req.file.buffer,
        req.user._id.toString(),
      );
    } catch (error) {
      return respondToCloudinaryFailure(res, error, "profile photo");
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        avatarUrl: uploaded.secure_url,
        avatarPublicId: uploaded.public_id,
      },
      { new: true, runValidators: true },
    );
    res.json({ user: publicProfile(user) });
  } catch (error) {
    next(error);
  }
}

export async function removeAvatar(req, res, next) {
  try {
    const publicId = avatarCloudinaryPublicId(req.user);
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatarUrl: "", avatarPublicId: "" },
      { new: true, runValidators: true },
    );
    if (publicId && hasCloudinaryCredentials()) {
      try {
        await cloudinary.uploader.destroy(publicId, {
          resource_type: "image",
          invalidate: true,
        });
      } catch (error) {
        console.warn(
          "Could not remove the old Cloudinary avatar asset:",
          error.message,
        );
      }
    }
    res.json({ user: publicProfile(user) });
  } catch (error) {
    next(error);
  }
}

export async function uploadBanner(req, res, next) {
  try {
    if (!req.file)
      return res
        .status(400)
        .json({ error: "Choose a JPEG, PNG, WebP, or AVIF banner image." });
    if (!hasCloudinaryCredentials()) {
      return res
        .status(503)
        .json({
          error:
            "Custom banner uploads need Cloudinary credentials in backend/.env.",
        });
    }

    let uploaded;
    try {
      uploaded = await uploadBannerAsset(
        req.file.buffer,
        `${req.user._id.toString()}-profile-banner`,
      );
    } catch (error) {
      return respondToCloudinaryFailure(res, error, "banner");
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        profileBannerUrl: uploaded.secure_url,
        profileBannerPublicId: uploaded.public_id,
      },
      { new: true, runValidators: true },
    );
    res.json({ user: publicProfile(user) });
  } catch (error) {
    next(error);
  }
}
