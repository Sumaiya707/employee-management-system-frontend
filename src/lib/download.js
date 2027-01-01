
// এই ফাইলের কাজ হলো Backend থেকে CSV, PDF বা অন্য file এনে
// Browser-এ download করা অথবা নতুন tab-এ open করা।
// File তৈরি করে Backend; এই ফাইল শুধু file গ্রহণ ও দেখানোর কাজ করে।

import { API_BASE_URL, toQueryString } from '@/api/baseApi'

// Backend থেকে file আনার জন্য request পাঠায়।
async function fetchFile(path, params, failMessage) {

  // ********** BACKEND FILE REQUEST **************

  // Login cookie পাঠিয়ে Backend থেকে file চায়**********।
  const response = await fetch(
    API_BASE_URL + path + toQueryString(params),
    { credentials: 'include' }
  )

  // Request ব্যর্থ হলে Backend-এর error message দেখায়।
  if (!response.ok) {
    let message = failMessage

    try {
      const body = await response.json()

      if (body && body.message) {
        message = body.message
      }
    } catch {
      // JSON message না পেলে সাধারণ error message ব্যবহার করে।
    }

    throw new Error(message)
  }

  return response
}

// CSV অথবা PDF report Backend থেকে নিয়ে download করে*******************।
export async function downloadReport(path, params, fileName) {

  // ********** REPORT DOWNLOAD *******************

  const response = await fetchFile(
    path,
    params,
    'The file could not be downloaded. Please try again.'
  )

  // Backend response header-এ file-এর নাম পাঠালে সেটি ব্যবহার করে।
  const disposition = response.headers.get('Content-Disposition') || ''
  const match = disposition.match(/filename="([^"]+)"/)

  if (match) {
    fileName = match[1]
  }

  // Backend থেকে পাওয়া file data Blob হিসেবে নেয়।
  const blob = await response.blob()

  // File download করার জন্য temporary URL এবং link তৈরি করে*************।
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = fileName

  // Link click করিয়ে Browser-এ file download শুরু করে।
  document.body.appendChild(link)
  link.click()
  link.remove()

  // Download শুরু হওয়ার পর temporary URL memory থেকে সরিয়ে দেয়*****************।
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Backend-এর PDF অথবা image file নতুন browser tab-এ দেখায়*******************।
export async function viewFile(path) {

  // ********** FILE VIEW IN NEW TAB **********

  // Request শেষ হওয়ার আগেই tab খোলে, যাতে popup block না হয়।
  const tab = window.open('', '_blank')

  if (!tab) {
    throw new Error(
      'Please allow pop-ups for this site to view the file, or use Download.'
    )
  }

  try {
    // Backend থেকে file নিয়ে আসে।
    const response = await fetchFile(
      path,
      {},
      'The file could not be opened. Please try again.'
    )

    // File data Blob হিসেবে নিয়ে নতুন tab-এ দেখায়।
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)

    tab.location.href = url

    // File দেখানোর পর temporary URL memory থেকে সরিয়ে দেয়।
    setTimeout(() => URL.revokeObjectURL(url), 60000)

  } catch (error) {
    // File open না হলে নতুন tab বন্ধ করে error পাঠায়।
    tab.close()
    throw error
  }
}