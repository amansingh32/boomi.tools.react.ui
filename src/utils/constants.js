const serverIp = import.meta.env.VITE_SERVER_IP;

export const SERVER_URL=`http://${serverIp}:8181`

export const API_URL=`${SERVER_URL}/api/logtable/getDataBySqlQuery`;
export const FETCH_COLUMNS_API=`${SERVER_URL}/api/logtable/columns`;

export const GRAPH_APIS={
    BACKLOG_MES_API:`${SERVER_URL}/api/backlog-2011-mes`
}

export const formatDateForSQL=(date) =>{

    const istOffset = 5.5 * 60 * 60 * 1000;
    const utcTime = date.getTime() + date.getTimezoneOffset() * 60 * 1000;
    const istTime = new Date(utcTime + istOffset);

    return (
      istTime.getFullYear() +
      "-" +
      String(istTime.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(istTime.getDate()).padStart(2, "0") +
      "T" +
      String(istTime.getHours()).padStart(2, "0") +
      ":" +
      String(istTime.getMinutes()).padStart(2, "0") +
      ":" +
      String(istTime.getSeconds()).padStart(2, "0")
    );
  }