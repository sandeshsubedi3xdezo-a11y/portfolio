import { File } from 'node:buffer'
import { describe, expect, it } from 'vitest'
import { BUCKET_RULES, buildResumeUrls, validateFileForBucket } from '@/lib/storage'

function makeFile(name: string, type: string, size = 1024): File {
  return new File([new Uint8Array(size)], name, { type })
}

describe('storage bucket rules', () => {
  it('accepts valid images for image-only buckets', () => {
    expect(validateFileForBucket(makeFile('photo.png', 'image/png'), 'gallery')).toBeNull()
    expect(validateFileForBucket(makeFile('photo.webp', 'image/webp'), 'projects')).toBeNull()
    expect(validateFileForBucket(makeFile('logo.avif', 'image/avif'), 'organizations')).toBeNull()
  })

  it('rejects non-images in image-only buckets', () => {
    const pdf = makeFile('cv.pdf', 'application/pdf')
    expect(validateFileForBucket(pdf, 'gallery')).toMatch(/JPG, PNG/)
    expect(validateFileForBucket(pdf, 'profile')).toMatch(/JPG, PNG/)
  })

  it('accepts certificate images and PDFs in the certifications bucket', () => {
    expect(validateFileForBucket(makeFile('cert.pdf', 'application/pdf'), 'certifications')).toBeNull()
    expect(validateFileForBucket(makeFile('cert.jpg', 'image/jpeg'), 'certifications')).toBeNull()
    expect(validateFileForBucket(makeFile('cert.txt', 'text/plain'), 'certifications')).toMatch(/PDF/)
  })

  it('accepts only PDFs in the resumes bucket', () => {
    expect(validateFileForBucket(makeFile('resume.pdf', 'application/pdf'), 'resumes')).toBeNull()
    // Browsers sometimes leave the MIME type empty for .pdf files.
    expect(validateFileForBucket(makeFile('resume.pdf', ''), 'resumes')).toBeNull()
    expect(validateFileForBucket(makeFile('resume.png', 'image/png'), 'resumes')).toBe('Only PDF files are allowed here.')
    expect(validateFileForBucket(makeFile('resume.docx', 'application/msword'), 'resumes')).toBe('Only PDF files are allowed here.')
  })

  it('rejects empty files and files above each bucket limit', () => {
    expect(validateFileForBucket(makeFile('empty.png', 'image/png', 0), 'gallery')).toBe('That file is empty.')
    const tooBigForGallery = makeFile('big.png', 'image/png', BUCKET_RULES.gallery.maxBytes + 1)
    expect(validateFileForBucket(tooBigForGallery, 'gallery')).toMatch(/too large/i)
    // A 6 MB image is fine for certifications (10 MB limit) but not gallery (5 MB).
    const sixMb = makeFile('cert.png', 'image/png', 6 * 1024 * 1024)
    expect(validateFileForBucket(sixMb, 'certifications')).toBeNull()
    expect(validateFileForBucket(sixMb, 'gallery')).toMatch(/too large/i)
    const tooBigForResume = makeFile('cv.pdf', 'application/pdf', BUCKET_RULES.resumes.maxBytes + 1)
    expect(validateFileForBucket(tooBigForResume, 'resumes')).toMatch(/too large/i)
  })

  it('documents rules for every supported bucket', () => {
    expect(Object.keys(BUCKET_RULES).sort()).toEqual([
      'certifications',
      'gallery',
      'organizations',
      'profile',
      'projects',
      'resumes',
    ])
  })
})

describe('resume URLs', () => {
  it('builds a public view URL and a forced-download URL', () => {
    const { url, downloadUrl } = buildResumeUrls('documents/resume.pdf', 'Aarav-Sharma-CV.pdf')
    expect(url).toContain('/storage/v1/object/public/resumes/documents/resume.pdf')
    expect(downloadUrl).toContain('/storage/v1/object/public/resumes/documents/resume.pdf')
    expect(downloadUrl).toContain('download=')
    expect(downloadUrl).not.toBe(url)
  })
})
