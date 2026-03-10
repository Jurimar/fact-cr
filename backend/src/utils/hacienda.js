const db = require('../config/database');
const Compania = require('../models/Compania');
const moment = require('moment-timezone');
const { construirXML } = require('./xmlFactura');

// Generar consecutivo según compañía y tipo de documento
async function generarConsecutivo(companiaId, tipoDocumento) {
  console.log('Buscando compañía con ID:', companiaId);
  
  const compania = await Compania.obtenerPorId(companiaId);
  
  console.log('Compañía encontrada:', compania);
  
  if (!compania) {
    throw new Error('No se encontro la compania con ID: ' + companiaId);
  }
  
  const campo = tipoDocumento === '01' ? 'consecutivo_fe' : 'consecutivo_te';
  console.log('Campo consecutivo:', campo);
  console.log('Valor del consecutivo:', compania[campo]);
  
  let consecutivo = compania[campo] || '00100001010000000001';
  
  const partes = consecutivo.match(/(\d{3})(\d{5})(\d{2})(\d{10})/);

  if (!partes) {
    throw new Error('Formato de consecutivo invalido: ' + consecutivo);
  }

  const sucursal = partes[1];
  const terminal = partes[2];
  const tipoActual = partes[3];
  const numero = parseInt(partes[4]) + 1;

  const nuevoConsecutivo = sucursal + terminal + tipoDocumento + numero.toString().padStart(10, '0');
  
  await Compania.actualizarConsecutivo(companiaId, tipoDocumento === '01' ? 'fe' : 'te', nuevoConsecutivo);
  
  return nuevoConsecutivo;
}

// Generar clave numérica de 50 dígitos
function generarClave(facturaData, consecutivo) {
  const fecha = moment(facturaData.fecha_emision).tz('America/Costa_Rica');
  
  const pais = '506';
  const dia = fecha.format('DD');
  const mes = fecha.format('MM');
  const anio = fecha.format('YY');
  
  const cedula = '3101234567'.padStart(12, '0');
  
  const consec = consecutivo.slice(-20);
  const situacion = '1';
  const codigoSeguridad = Math.floor(10000000 + Math.random() * 90000000).toString();
  
  const clave = pais + dia + mes + anio + cedula + consec + situacion + codigoSeguridad;
  
  return clave;
}

module.exports = {
  generarConsecutivo,
  generarClave,
  construirXML
};