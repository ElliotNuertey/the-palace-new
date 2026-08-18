import { useEffect, useState } from "react";

import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";

import {
  getDownloadURL,
  ref,
  uploadBytes,
} from "firebase/storage";

import {
  db,
  storage,
} from "../../firebase/firebase";

const emptyFacility = {
  name: "",
  type: "Venue",
  price: 2000,
  capacity: 20,
  bookingType: "daily",
  status: "available",
  description: "",
  image: "",
};

const MAX_IMAGE_SIZE =
  5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

function AdminFacilities() {
  const [
    facilities,
    setFacilities,
  ] = useState([]);

  const [
    formData,
    setFormData,
  ] = useState(
    emptyFacility,
  );

  const [
    editingFacilityId,
    setEditingFacilityId,
  ] = useState(null);

  const [
    selectedImage,
    setSelectedImage,
  ] = useState(null);

  const [
    imagePreview,
    setImagePreview,
  ] = useState("");

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    saving,
    setSaving,
  ] = useState(false);

  const [
    uploadingImage,
    setUploadingImage,
  ] = useState(false);

  const [error, setError] =
    useState("");

  const [
    success,
    setSuccess,
  ] = useState("");

  async function loadFacilities() {
    try {
      setLoading(true);
      setError("");

      const facilitiesRef =
        collection(
          db,
          "facilities",
        );

      const facilitiesQuery =
        query(
          facilitiesRef,
          orderBy(
            "name",
            "asc",
          ),
        );

      const snapshot =
        await getDocs(
          facilitiesQuery,
        );

      const data =
        snapshot.docs.map(
          (item) => ({
            id: item.id,
            ...item.data(),
          }),
        );

      setFacilities(data);
    } catch (err) {
      console.error(
        "Error loading facilities:",
        err,
      );

      setError(
        "Unable to load facilities.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFacilities();
  }, []);

  function handleChange(event) {
    const {
      name,
      value,
    } = event.target;

    setFormData(
      (previous) => ({
        ...previous,
        [name]: value,
      }),
    );
  }

  function handleImageChange(
    event,
  ) {
    const file =
      event.target.files?.[0];

    if (!file) {
      return;
    }

    setError("");
    setSuccess("");

    if (
      !ALLOWED_IMAGE_TYPES.includes(
        file.type,
      )
    ) {
      event.target.value = "";

      setSelectedImage(
        null,
      );

      setImagePreview(
        formData.image || "",
      );

      setError(
        "Please choose a JPG, PNG, WEBP or GIF image.",
      );

      return;
    }

    if (
      file.size >
      MAX_IMAGE_SIZE
    ) {
      event.target.value = "";

      setSelectedImage(
        null,
      );

      setImagePreview(
        formData.image || "",
      );

      setError(
        "Image size must not exceed 5 MB.",
      );

      return;
    }

    setSelectedImage(
      file,
    );

    const previewUrl =
      URL.createObjectURL(
        file,
      );

    setImagePreview(
      previewUrl,
    );
  }

  function resetForm() {
    setFormData(
      emptyFacility,
    );

    setEditingFacilityId(
      null,
    );

    setSelectedImage(
      null,
    );

    setImagePreview("");

    setError("");
    setSuccess("");
  }

  function handleEdit(
    facility,
  ) {
    setEditingFacilityId(
      facility.id,
    );

    setFormData({
      name:
        facility.name || "",

      type:
        facility.type ||
        "Venue",

      price:
        facility.price ??
        2000,

      capacity:
        facility.capacity ??
        20,

      bookingType:
        facility.bookingType ||
        "daily",

      status:
        facility.status ||
        "available",

      description:
        facility.description ||
        "",

      image:
        facility.image ||
        "",
    });

    setSelectedImage(
      null,
    );

    setImagePreview(
      facility.image || "",
    );

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior:
        "smooth",
    });
  }

  async function uploadFacilityImage(
    facilityId,
  ) {
    if (!selectedImage) {
      return (
        formData.image || ""
      );
    }

    try {
      setUploadingImage(
        true,
      );

      const safeFileName =
        selectedImage.name
          .replace(
            /[^a-zA-Z0-9.-]/g,
            "-",
          );

      const imagePath =
        `facilities/${facilityId}/${Date.now()}-${safeFileName}`;

      const imageRef =
        ref(
          storage,
          imagePath,
        );

      await uploadBytes(
        imageRef,
        selectedImage,
        {
          contentType:
            selectedImage.type,
        },
      );

      const downloadUrl =
        await getDownloadURL(
          imageRef,
        );

      return downloadUrl;
    } finally {
      setUploadingImage(
        false,
      );
    }
  }

  async function handleSubmit(
    event,
  ) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const trimmedName =
        formData.name.trim();

      if (!trimmedName) {
        throw new Error(
          "Facility name is required.",
        );
      }

      const facilityId =
        editingFacilityId ||
        trimmedName
          .toLowerCase()
          .replace(
            /[^a-z0-9]+/g,
            "-",
          )
          .replace(
            /(^-|-$)/g,
            "",
          );

      const imageUrl =
        await uploadFacilityImage(
          facilityId,
        );

      const facilityRef =
        doc(
          db,
          "facilities",
          facilityId,
        );

      await setDoc(
        facilityRef,
        {
          name:
            trimmedName,

          type:
            formData.type.trim() ||
            "Venue",

          price:
            Number(
              formData.price,
            ),

          capacity:
            Number(
              formData.capacity,
            ),

          bookingType:
            formData.bookingType,

          status:
            formData.status,

          description:
            formData.description.trim(),

          image:
            imageUrl,
        },
      );

      setSuccess(
        editingFacilityId
          ? "Facility updated successfully."
          : "Facility added successfully.",
      );

      setFormData(
        emptyFacility,
      );

      setEditingFacilityId(
        null,
      );

      setSelectedImage(
        null,
      );

      setImagePreview("");

      await loadFacilities();
    } catch (err) {
      console.error(
        "Error saving facility:",
        err,
      );

      if (
        err.code ===
        "permission-denied"
      ) {
        setError(
          "You don't have permission to manage facilities. Check your Firebase Storage Rules and Firestore Rules.",
        );
      } else {
        setError(
          err.message ||
            "Unable to save the facility.",
        );
      }
    } finally {
      setSaving(false);
      setUploadingImage(
        false,
      );
    }
  }

  async function handleDelete(
    facilityId,
  ) {
    const confirmed =
      window.confirm(
        "Are you sure you want to delete this facility?",
      );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      await deleteDoc(
        doc(
          db,
          "facilities",
          facilityId,
        ),
      );

      setSuccess(
        "Facility deleted successfully.",
      );

      if (
        editingFacilityId ===
        facilityId
      ) {
        resetForm();
      }

      await loadFacilities();
    } catch (err) {
      console.error(
        "Error deleting facility:",
        err,
      );

      if (
        err.code ===
        "permission-denied"
      ) {
        setError(
          "You don't have permission to delete facilities. Check your Firestore Rules.",
        );
      } else {
        setError(
          "Unable to delete the facility.",
        );
      }
    }
  }

  const isBusy =
    saving ||
    uploadingImage;

  return (
    <div>
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
          Property Management
        </p>

        <h2 className="mt-2 text-3xl font-bold text-[#142d4c]">
          Facilities
        </h2>

        <p className="mt-2 text-slate-600">
          Manage the Events
          Ground and Entire
          Facility.
        </p>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-6 text-green-700">
          {success}
        </div>
      )}

      <div className="mt-8 grid gap-8 xl:grid-cols-[430px_1fr]">
        {/* FORM */}

        <div className="h-fit rounded-2xl bg-white p-6 shadow-sm md:p-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-[#142d4c]">
                {editingFacilityId
                  ? "Edit Facility"
                  : "Add Facility"}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                {editingFacilityId
                  ? "Update the facility information."
                  : "Create a new facility."}
              </p>
            </div>

            {editingFacilityId && (
              <button
                type="button"
                onClick={
                  resetForm
                }
                className="text-sm font-semibold text-[#f95959] hover:text-[#142d4c]"
              >
                Cancel
              </button>
            )}
          </div>

          <form
            onSubmit={
              handleSubmit
            }
            className="mt-7 space-y-5"
          >
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Facility name
              </label>

              <input
                type="text"
                name="name"
                value={
                  formData.name
                }
                onChange={
                  handleChange
                }
                placeholder="Events Ground"
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-[#142d4c]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Facility type
              </label>

              <input
                type="text"
                name="type"
                value={
                  formData.type
                }
                onChange={
                  handleChange
                }
                placeholder="Venue"
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-[#142d4c]"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Price
                </label>

                <input
                  type="number"
                  name="price"
                  value={
                    formData.price
                  }
                  onChange={
                    handleChange
                  }
                  min="0"
                  required
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-[#142d4c]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Capacity
                </label>

                <input
                  type="number"
                  name="capacity"
                  value={
                    formData.capacity
                  }
                  onChange={
                    handleChange
                  }
                  min="1"
                  required
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-[#142d4c]"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Booking type
              </label>

              <select
                name="bookingType"
                value={
                  formData.bookingType
                }
                onChange={
                  handleChange
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-[#142d4c]"
              >
                <option value="daily">
                  Daily
                </option>

                <option value="hourly">
                  Hourly
                </option>

                <option value="nightly">
                  Nightly
                </option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Status
              </label>

              <select
                name="status"
                value={
                  formData.status
                }
                onChange={
                  handleChange
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-[#142d4c]"
              >
                <option value="available">
                  Available
                </option>

                <option value="maintenance">
                  Maintenance
                </option>

                <option value="inactive">
                  Inactive
                </option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Description
              </label>

              <textarea
                name="description"
                value={
                  formData.description
                }
                onChange={
                  handleChange
                }
                rows="5"
                placeholder="Describe the facility..."
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-[#142d4c]"
              />
            </div>

            {/* IMAGE UPLOAD */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Facility image
              </label>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={
                  handleImageChange
                }
                className="block w-full cursor-pointer rounded-xl border border-slate-300 bg-white text-sm text-slate-600 file:mr-4 file:border-0 file:bg-[#142d4c] file:px-4 file:py-3 file:font-semibold file:text-white hover:file:bg-[#f95959]"
              />

              <p className="mt-2 text-xs leading-5 text-slate-500">
                JPG, PNG, WEBP or GIF.
                Maximum size: 5 MB.
              </p>

              {imagePreview && (
                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  <img
                    src={
                      imagePreview
                    }
                    alt="Facility preview"
                    className="h-56 w-full object-cover"
                  />
                </div>
              )}

              {selectedImage && (
                <p className="mt-2 break-all text-xs text-slate-500">
                  Selected:{" "}
                  {selectedImage.name}
                </p>
              )}

              {editingFacilityId &&
                !selectedImage &&
                formData.image && (
                  <p className="mt-2 text-xs text-green-600">
                    Current facility
                    image will remain
                    unless you select
                    a new image.
                  </p>
                )}
            </div>

            <button
              type="submit"
              disabled={
                isBusy
              }
              className="w-full rounded-full bg-[#142d4c] px-6 py-4 font-semibold text-white transition hover:bg-[#f95959] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {uploadingImage
                ? "Uploading image..."
                : saving
                  ? "Saving..."
                  : editingFacilityId
                    ? "Update Facility"
                    : "Add Facility"}
            </button>
          </form>
        </div>

        {/* FACILITIES TABLE */}

        <div className="rounded-2xl bg-white p-6 shadow-sm md:p-7">
          <div>
            <h3 className="text-xl font-bold text-[#142d4c]">
              Existing
              Facilities
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {facilities.length}{" "}
              facilit
              {facilities.length ===
              1
                ? "y"
                : "ies"}
            </p>
          </div>

          {loading ? (
            <div className="py-16 text-center text-slate-500">
              Loading
              facilities...
            </div>
          ) : facilities.length ===
            0 ? (
            <div className="py-16 text-center text-slate-500">
              No facilities
              found.
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[800px] text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-4">
                      Facility
                    </th>

                    <th className="px-4 py-4">
                      Price
                    </th>

                    <th className="px-4 py-4">
                      Capacity
                    </th>

                    <th className="px-4 py-4">
                      Booking
                    </th>

                    <th className="px-4 py-4">
                      Status
                    </th>

                    <th className="px-4 py-4">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {facilities.map(
                    (facility) => (
                      <tr
                        key={
                          facility.id
                        }
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="px-4 py-5">
                          <div className="flex items-center gap-3">
                            {facility.image ? (
                              <img
                                src={
                                  facility.image
                                }
                                alt={
                                  facility.name
                                }
                                className="h-14 w-14 rounded-xl object-cover"
                              />
                            ) : (
                              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[10px] font-medium text-slate-400">
                                No image
                              </div>
                            )}

                            <div>
                              <p className="font-semibold text-[#142d4c]">
                                {
                                  facility.name
                                }
                              </p>

                              <p className="mt-1 text-sm text-slate-500">
                                {
                                  facility.type
                                }
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-5 text-sm text-slate-700">
                          GHS{" "}
                          {Number(
                            facility.price ||
                              0,
                          ).toLocaleString()}
                        </td>

                        <td className="px-4 py-5 text-sm text-slate-700">
                          {
                            facility.capacity
                          }
                        </td>

                        <td className="px-4 py-5 text-sm capitalize text-slate-700">
                          {
                            facility.bookingType
                          }
                        </td>

                        <td className="px-4 py-5">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                              facility.status ===
                              "available"
                                ? "bg-green-100 text-green-700"
                                : facility.status ===
                                    "maintenance"
                                  ? "bg-yellow-100 text-yellow-700"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {
                              facility.status
                            }
                          </span>
                        </td>

                        <td className="px-4 py-5">
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleEdit(
                                  facility,
                                )
                              }
                              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-[#142d4c] transition hover:bg-slate-50"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleDelete(
                                  facility.id,
                                )
                              }
                              className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminFacilities;