import swaggerJSDoc from "swagger-jsdoc";
import config from "./config.js";

const options = {
    definition: {
        openapi:"3.0.0",
        info:{
            title:"Shipnow",
            version:"1.0.0",
            description:"Documentación de la API. Los endpoints /api/mocks y /api/loggerTest solo están disponibles fuera de producción."
        },
        servers:[{url: config.apiBaseUrl}],

    }, apis:["./src/routes/*.js"],
    failOnErrors: true
   
}

export default swaggerJSDoc(options)