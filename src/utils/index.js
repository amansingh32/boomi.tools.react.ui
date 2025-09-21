import axios from "axios";

export const apiHandler = async (
  url,
  body = {},
  setLoading = () => {},
  method = "POST"
) => {
  setLoading(true);
  try {
    let response;

    if (method.toUpperCase() === "GET") {
      response = await axios.get(url, { params: body }); 
    } else {
      response = await axios.post(url, body); 
    }

    return {
      data: response.data,
      success: true,
    };
  } catch (error) {
    console.error("API Error:", error);

    return {
      success: false,
      message:
        error.response?.data?.message ||
        error.message ||
        "Something went wrong",
    };
  } finally {
    setLoading(false);
  }
};
