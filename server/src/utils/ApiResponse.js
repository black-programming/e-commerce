export class ApiResponse {
  constructor(statusCode, data, message = 'Operation successful', pagination = undefined) {
    this.success = statusCode >= 200 && statusCode < 400;
    this.message = message;
    this.data = data;
    if (pagination !== undefined) {
      this.pagination = pagination;
    }
  }

  static paginated(data, pagination, message = 'Retrieved successfully') {
    return new ApiResponse(200, data, message, pagination);
  }
}
