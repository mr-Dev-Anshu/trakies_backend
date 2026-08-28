export const validateInput = (input) => {
  return (
    input === undefined ||
    input === null ||
    (typeof input === "string" && input.trim() === "")
  );
};