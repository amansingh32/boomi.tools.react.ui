import ApiService from "./apiService";

class PersonService extends ApiService {
  constructor(serverIp = import.meta.env.VITE_SERVER_IP) {
    const baseURL = `http://${serverIp}:8181/api/v1/person`;
    super(baseURL);
  }

  getAllPersons() {
    return this.get("");
  }

  getPersonId(id) {
    return this.get(`/${id}`);
  }

  createPerson(person) {
    return this.post("", person);
  }

  updatePerson(id, person) {
    return this.put(`/${id}`, person);
  }

  deletePerson(id) {
    return this.delete(`/${id}`);
  }
}

export default new PersonService();
