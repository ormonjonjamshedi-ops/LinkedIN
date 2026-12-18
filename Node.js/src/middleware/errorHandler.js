module.exports = function errorHandler(error, req, res, next) {
  if (error.status === 400 || error.status === 413) {
    return res.status(error.status).json({ message: "Проверьте формат и размер данных" });
  }
  console.error(error.message);
  res.status(500).json({ message: "Ошибка сервера" });
};
